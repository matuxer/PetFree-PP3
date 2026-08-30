package ar.edu.ies9008.petfree.auth;

import ar.edu.ies9008.petfree.usuario.CrearUsuarioRequest;
import ar.edu.ies9008.petfree.usuario.Usuario;
import ar.edu.ies9008.petfree.usuario.UsuarioRepository;
import ar.edu.ies9008.petfree.usuario.UsuarioResponse;
import ar.edu.ies9008.petfree.usuario.UsuarioService;
import org.springframework.security.authentication.BadCredentialsException;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@Transactional
public class AuthService {

    private final UsuarioService usuarioService;
    private final UsuarioRepository usuarioRepository;
    private final PasswordEncoder passwordEncoder;
    private final JwtService jwtService;

    public AuthService(UsuarioService usuarioService, UsuarioRepository usuarioRepository,
                       PasswordEncoder passwordEncoder, JwtService jwtService) {
        this.usuarioService = usuarioService;
        this.usuarioRepository = usuarioRepository;
        this.passwordEncoder = passwordEncoder;
        this.jwtService = jwtService;
    }

    public AuthResponse registrar(CrearUsuarioRequest request) {
        UsuarioResponse usuario = usuarioService.crear(request);
        String token = jwtService.generarToken(usuario.id());
        return new AuthResponse(token, usuario);
    }

    public AuthResponse iniciarSesion(LoginRequest request) {
        String email = request.email().trim().toLowerCase();
        Usuario usuario = usuarioRepository.findByEmail(email).orElse(null);

        if (usuario == null || !usuario.isActivo()
                || !passwordEncoder.matches(request.password(), usuario.getPasswordHash())) {
            throw new BadCredentialsException("Email o contraseña incorrectos");
        }

        String token = jwtService.generarToken(usuario.getId());
        return new AuthResponse(token, UsuarioResponse.desde(usuario));
    }
}
