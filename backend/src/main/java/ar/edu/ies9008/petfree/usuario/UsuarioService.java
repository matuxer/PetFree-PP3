package ar.edu.ies9008.petfree.usuario;

import ar.edu.ies9008.petfree.common.exception.RecursoNoEncontradoException;
import ar.edu.ies9008.petfree.common.exception.ReglaNegocioException;
import ar.edu.ies9008.petfree.departamento.Departamento;
import ar.edu.ies9008.petfree.departamento.DepartamentoRepository;
import ar.edu.ies9008.petfree.paseador.PaseadorPerfil;
import ar.edu.ies9008.petfree.paseador.PaseadorPerfilRepository;
import ar.edu.ies9008.petfree.paseador.PerfilPaseadorRequest;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.ArrayList;
import java.util.List;

@Service
@Transactional
public class UsuarioService {

    private final UsuarioRepository usuarioRepository;
    private final DepartamentoRepository departamentoRepository;
    private final PaseadorPerfilRepository paseadorPerfilRepository;
    private final PasswordEncoder passwordEncoder;

    public UsuarioService(UsuarioRepository usuarioRepository, DepartamentoRepository departamentoRepository,
                          PaseadorPerfilRepository paseadorPerfilRepository, PasswordEncoder passwordEncoder) {
        this.usuarioRepository = usuarioRepository;
        this.departamentoRepository = departamentoRepository;
        this.paseadorPerfilRepository = paseadorPerfilRepository;
        this.passwordEncoder = passwordEncoder;
    }

    public List<UsuarioResponse> listar() {
        List<UsuarioResponse> respuesta = new ArrayList<>();
        for (Usuario usuario : usuarioRepository.findAllByOrderByApellidoAscNombreAsc()) {
            respuesta.add(UsuarioResponse.desde(usuario));
        }
        return respuesta;
    }

    public UsuarioResponse buscarPorId(Long id) {
        return UsuarioResponse.desde(buscarUsuario(id));
    }

    public UsuarioResponse crear(CrearUsuarioRequest request) {
        if (request.rol() == Rol.ADMIN) {
            throw new ReglaNegocioException("No se puede crear un usuario con rol ADMIN por este medio");
        }
        if (request.rol() == Rol.PASEADOR && request.perfilPaseador() == null) {
            throw new ReglaNegocioException("El perfil de paseador es obligatorio para el rol PASEADOR");
        }

        String email = request.email().trim().toLowerCase();
        if (usuarioRepository.existsByEmail(email)) {
            throw new ReglaNegocioException("Ya existe un usuario con ese email");
        }

        Usuario usuario = new Usuario();
        usuario.setNombre(request.nombre());
        usuario.setApellido(request.apellido());
        usuario.setEmail(email);
        usuario.setPasswordHash(passwordEncoder.encode(request.password()));
        usuario.setTelefono(request.telefono());
        usuario.setRol(request.rol());
        usuario.setDepartamento(buscarDepartamento(request.departamentoId()));
        usuarioRepository.save(usuario);

        if (request.rol() == Rol.PASEADOR) {
            PerfilPaseadorRequest datosPerfil = request.perfilPaseador();
            PaseadorPerfil perfil = new PaseadorPerfil();
            perfil.setUsuario(usuario);
            perfil.setDepartamentoOperativo(buscarDepartamento(datosPerfil.departamentoOperativoId()));
            if (datosPerfil.experienciaAnios() != null) {
                perfil.setExperienciaAnios(datosPerfil.experienciaAnios());
            }
            perfil.setDescripcion(datosPerfil.descripcion());
            paseadorPerfilRepository.save(perfil);
        }

        return UsuarioResponse.desde(usuario);
    }

    public UsuarioResponse actualizar(Long id, ActualizarUsuarioRequest request) {
        Usuario usuario = buscarUsuario(id);
        usuario.setNombre(request.nombre());
        usuario.setApellido(request.apellido());
        usuario.setTelefono(request.telefono());
        usuario.setDepartamento(buscarDepartamento(request.departamentoId()));
        usuarioRepository.save(usuario);
        return UsuarioResponse.desde(usuario);
    }

    public void eliminar(Long id) {
        Usuario usuario = buscarUsuario(id);
        usuario.setActivo(false);
        usuarioRepository.save(usuario);
    }

    private Usuario buscarUsuario(Long id) {
        return usuarioRepository.findById(id)
                .orElseThrow(() -> new RecursoNoEncontradoException("No existe un usuario con id " + id));
    }

    private Departamento buscarDepartamento(Long id) {
        return departamentoRepository.findById(id)
                .orElseThrow(() -> new RecursoNoEncontradoException("No existe un departamento con id " + id));
    }
}
