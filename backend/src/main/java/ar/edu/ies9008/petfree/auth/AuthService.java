package ar.edu.ies9008.petfree.auth;

import ar.edu.ies9008.petfree.common.exception.EmailNoVerificadoException;
import ar.edu.ies9008.petfree.common.exception.ReglaNegocioException;
import ar.edu.ies9008.petfree.email.EmailService;
import ar.edu.ies9008.petfree.email.PlantillaEmail;
import ar.edu.ies9008.petfree.usuario.CrearUsuarioRequest;
import ar.edu.ies9008.petfree.usuario.Usuario;
import ar.edu.ies9008.petfree.usuario.UsuarioRepository;
import ar.edu.ies9008.petfree.usuario.UsuarioResponse;
import ar.edu.ies9008.petfree.usuario.UsuarioService;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.security.authentication.BadCredentialsException;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Clock;
import java.time.LocalDateTime;
import java.util.UUID;

@Service
@Transactional
public class AuthService {

    private static final int HORAS_VALIDEZ_TOKEN = 24;
    // Mínimo entre dos mails de verificación al mismo usuario, para que no se pueda usar
    // "reenviar" para llenarle la bandeja de mails a alguien.
    private static final int MINUTOS_ENTRE_REENVIOS = 1;

    private final UsuarioService usuarioService;
    private final UsuarioRepository usuarioRepository;
    private final PasswordEncoder passwordEncoder;
    private final JwtService jwtService;
    private final TokenVerificacionRepository tokenRepository;
    private final EmailService emailService;
    private final Clock reloj;
    private final String frontendUrl;

    public AuthService(UsuarioService usuarioService, UsuarioRepository usuarioRepository,
                       PasswordEncoder passwordEncoder, JwtService jwtService,
                       TokenVerificacionRepository tokenRepository, EmailService emailService, Clock reloj,
                       @Value("${app.frontend-url}") String frontendUrl) {
        this.usuarioService = usuarioService;
        this.usuarioRepository = usuarioRepository;
        this.passwordEncoder = passwordEncoder;
        this.jwtService = jwtService;
        this.tokenRepository = tokenRepository;
        this.emailService = emailService;
        this.reloj = reloj;
        this.frontendUrl = frontendUrl;
    }

    /**
     * Crea el usuario y le manda el mail de verificación. Ya NO devuelve el token JWT: el usuario
     * recién puede iniciar sesión después de hacer clic en el link del mail.
     */
    public MensajeResponse registrar(CrearUsuarioRequest request) {
        UsuarioResponse creado = usuarioService.crear(request);
        Usuario usuario = usuarioRepository.findById(creado.id()).orElseThrow();
        enviarMailDeVerificacion(usuario);
        return new MensajeResponse("Te enviamos un mail a " + usuario.getEmail() + " para activar tu cuenta.");
    }

    /** Marca la cuenta como verificada si el token existe, no venció y no se usó antes. */
    public MensajeResponse verificarEmail(String token) {
        TokenVerificacion tokenVerificacion = tokenRepository.findByToken(token)
                .orElseThrow(() -> new ReglaNegocioException("El link de verificación no es válido"));

        // Si la cuenta ya está verificada (recargó la página, abrió el link otra vez o desde otro
        // dispositivo) no es un error: se le dice que ya puede entrar.
        if (tokenVerificacion.getUsuario().isEmailVerificado()) {
            return new MensajeResponse("Tu cuenta ya está verificada. Ya podés iniciar sesión.");
        }
        if (tokenVerificacion.isUsado()) {
            throw new ReglaNegocioException("Este link ya no es válido: pediste uno más nuevo. Usá el último mail que te llegó");
        }
        if (tokenVerificacion.getExpiraEn().isBefore(LocalDateTime.now(reloj))) {
            throw new ReglaNegocioException("El link venció. Pedí uno nuevo desde el inicio de sesión");
        }

        tokenVerificacion.setUsado(true);
        tokenVerificacion.getUsuario().setEmailVerificado(true);
        return new MensajeResponse("Tu cuenta quedó verificada. Ya podés iniciar sesión.");
    }

    /**
     * Manda un link nuevo e invalida los anteriores. Responde SIEMPRE lo mismo, exista o no el mail:
     * si respondiera distinto, cualquiera podría averiguar qué mails están registrados.
     */
    public MensajeResponse reenviarVerificacion(String email) {
        usuarioRepository.findByEmail(email.trim().toLowerCase())
                .filter(usuario -> usuario.isActivo() && !usuario.isEmailVerificado())
                .filter(usuario -> !mandadoHacePoco(usuario))
                .ifPresent(usuario -> {
                    for (TokenVerificacion anterior : tokenRepository.findByUsuarioIdAndUsadoFalse(usuario.getId())) {
                        anterior.setUsado(true);
                    }
                    enviarMailDeVerificacion(usuario);
                });
        return new MensajeResponse("Si el email está registrado y sin verificar, te enviamos un link nuevo.");
    }

    public AuthResponse iniciarSesion(LoginRequest request) {
        String email = request.email().trim().toLowerCase();
        Usuario usuario = usuarioRepository.findByEmail(email).orElse(null);

        if (usuario == null || !usuario.isActivo()
                || !passwordEncoder.matches(request.password(), usuario.getPasswordHash())) {
            throw new BadCredentialsException("Email o contraseña incorrectos");
        }
        // Se controla DESPUÉS de la contraseña: así nadie puede averiguar si un mail está sin verificar.
        if (!usuario.isEmailVerificado()) {
            throw new EmailNoVerificadoException("Tenés que verificar tu email antes de iniciar sesión. Revisá tu bandeja de entrada.");
        }

        String token = jwtService.generarToken(usuario.getId());
        return new AuthResponse(token, UsuarioResponse.desde(usuario));
    }

    /** true si al usuario se le mandó un mail de verificación hace menos de un minuto. */
    private boolean mandadoHacePoco(Usuario usuario) {
        return tokenRepository.findFirstByUsuarioIdOrderByExpiraEnDesc(usuario.getId())
                .map(ultimo -> ultimo.getExpiraEn().minusHours(HORAS_VALIDEZ_TOKEN))   // = cuándo se creó
                .map(creado -> creado.isAfter(LocalDateTime.now(reloj).minusMinutes(MINUTOS_ENTRE_REENVIOS)))
                .orElse(false);
    }

    /** Genera un token nuevo (vence en 24 horas) y manda el link por mail. */
    private void enviarMailDeVerificacion(Usuario usuario) {
        TokenVerificacion tokenVerificacion = new TokenVerificacion();
        tokenVerificacion.setUsuario(usuario);
        tokenVerificacion.setToken(UUID.randomUUID().toString());
        tokenVerificacion.setExpiraEn(LocalDateTime.now(reloj).plusHours(HORAS_VALIDEZ_TOKEN));
        tokenRepository.save(tokenVerificacion);

        String link = frontendUrl + "/verificar?token=" + tokenVerificacion.getToken();
        String html = PlantillaEmail.armar(
                "Activá tu cuenta",
                "Hola <strong>" + PlantillaEmail.escapar(usuario.getNombre()) + "</strong>, gracias por registrarte en"
                        + " PetFree. Para empezar a usar tu cuenta, confirmá tu email. El link vence en "
                        + HORAS_VALIDEZ_TOKEN + " horas.",
                "Verificar mi email",
                link);
        emailService.enviar(usuario.getEmail(), "Activá tu cuenta de PetFree", html);
    }
}
