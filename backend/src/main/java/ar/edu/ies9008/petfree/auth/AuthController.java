package ar.edu.ies9008.petfree.auth;

import ar.edu.ies9008.petfree.usuario.CrearUsuarioRequest;
import ar.edu.ies9008.petfree.usuario.UsuarioResponse;
import ar.edu.ies9008.petfree.usuario.UsuarioService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/auth")
public class AuthController {

    private final AuthService authService;
    private final UsuarioService usuarioService;

    public AuthController(AuthService authService, UsuarioService usuarioService) {
        this.authService = authService;
        this.usuarioService = usuarioService;
    }

    @PostMapping("/register")
    @ResponseStatus(HttpStatus.CREATED)
    public MensajeResponse registrar(@Valid @RequestBody CrearUsuarioRequest request) {
        return authService.registrar(request);
    }

    @PostMapping("/verificar")
    public MensajeResponse verificar(@Valid @RequestBody VerificarEmailRequest request) {
        return authService.verificarEmail(request.token());
    }

    @PostMapping("/reenviar-verificacion")
    public MensajeResponse reenviarVerificacion(@Valid @RequestBody ReenviarVerificacionRequest request) {
        return authService.reenviarVerificacion(request.email());
    }

    @PostMapping("/login")
    public AuthResponse iniciarSesion(@Valid @RequestBody LoginRequest request) {
        return authService.iniciarSesion(request);
    }

    @GetMapping("/me")
    public UsuarioResponse usuarioActual(@AuthenticationPrincipal Long usuarioId) {
        return usuarioService.buscarPorId(usuarioId);
    }
}
