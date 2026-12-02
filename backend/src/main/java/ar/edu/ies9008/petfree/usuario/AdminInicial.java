package ar.edu.ies9008.petfree.usuario;

import ar.edu.ies9008.petfree.common.exception.RecursoNoEncontradoException;
import ar.edu.ies9008.petfree.departamento.Departamento;
import ar.edu.ies9008.petfree.departamento.DepartamentoRepository;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;

@Component
public class AdminInicial implements ApplicationRunner {

    private final UsuarioRepository usuarioRepository;
    private final DepartamentoRepository departamentoRepository;
    private final PasswordEncoder passwordEncoder;
    private final String email;
    private final String password;

    public AdminInicial(UsuarioRepository usuarioRepository, DepartamentoRepository departamentoRepository,
                        PasswordEncoder passwordEncoder,
                        @Value("${app.admin.email:}") String email,
                        @Value("${app.admin.password:}") String password) {
        this.usuarioRepository = usuarioRepository;
        this.departamentoRepository = departamentoRepository;
        this.passwordEncoder = passwordEncoder;
        this.email = email.trim().toLowerCase();
        this.password = password;
    }

    @Override
    public void run(ApplicationArguments args) {
        if (email.isEmpty() || password.isBlank()) {
            return;
        }
        if (usuarioRepository.existsByEmail(email)) {
            return;
        }

        Departamento departamento = departamentoRepository.findById(1L)
                .orElseThrow(() -> new RecursoNoEncontradoException("No existe el departamento con id 1"));

        Usuario admin = new Usuario();
        admin.setNombre("Administrador");
        admin.setApellido("PetFree");
        admin.setEmail(email);
        admin.setPasswordHash(passwordEncoder.encode(password));
        admin.setRol(Rol.ADMIN);
        admin.setDepartamento(departamento);
        admin.setEmailVerificado(true);
        usuarioRepository.save(admin);
    }
}
