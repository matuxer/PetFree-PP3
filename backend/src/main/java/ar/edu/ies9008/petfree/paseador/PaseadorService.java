
package ar.edu.ies9008.petfree.paseador;

import ar.edu.ies9008.petfree.calificacion.CalificacionRepository;
import ar.edu.ies9008.petfree.common.exception.RecursoNoEncontradoException;
import ar.edu.ies9008.petfree.common.exception.ReglaNegocioException;
import ar.edu.ies9008.petfree.departamento.Departamento;
import ar.edu.ies9008.petfree.departamento.DepartamentoRepository;
import ar.edu.ies9008.petfree.usuario.Rol;
import ar.edu.ies9008.petfree.usuario.Usuario;
import ar.edu.ies9008.petfree.usuario.UsuarioRepository;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.ArrayList;
import java.util.List;

@Service
@Transactional
public class PaseadorService {

    private final PaseadorPerfilRepository paseadorPerfilRepository;
    private final UsuarioRepository usuarioRepository;
    private final DepartamentoRepository departamentoRepository;
    private final CalificacionRepository calificacionRepository;

    public PaseadorService(
            PaseadorPerfilRepository paseadorPerfilRepository,
            UsuarioRepository usuarioRepository,
            DepartamentoRepository departamentoRepository,
            CalificacionRepository calificacionRepository) {

        this.paseadorPerfilRepository = paseadorPerfilRepository;
        this.usuarioRepository = usuarioRepository;
        this.departamentoRepository = departamentoRepository;
        this.calificacionRepository = calificacionRepository;
    }

    public List<PaseadorResponse> listar(Long departamentoId) {

        List<PaseadorPerfil> perfiles;

        if (departamentoId == null) {
            perfiles = paseadorPerfilRepository.buscarDisponibles();
        } else {
            perfiles = paseadorPerfilRepository.buscarDisponiblesPorDepartamento(departamentoId);
        }

        List<PaseadorResponse> respuesta = new ArrayList<>();

        for (PaseadorPerfil perfil : perfiles) {
            respuesta.add(convertirResponse(perfil));
        }

        return respuesta;
    }

    public PaseadorResponse buscarPorId(Long id) {
        return convertirResponse(buscarPerfil(id));
    }

    public PaseadorResponse crear(CrearPaseadorRequest request) {

        Usuario usuario = usuarioRepository.findById(request.usuarioId())
                .orElseThrow(() -> new RecursoNoEncontradoException(
                        "No existe un usuario con id " + request.usuarioId()));

        if (usuario.getRol() != Rol.PASEADOR) {
            throw new ReglaNegocioException(
                    "El usuario indicado no tiene rol PASEADOR");
        }

        if (paseadorPerfilRepository.existsByUsuarioId(usuario.getId())) {
            throw new ReglaNegocioException(
                    "El usuario ya tiene un perfil de paseador");
        }

        PaseadorPerfil perfil = new PaseadorPerfil();
        perfil.setUsuario(usuario);
        perfil.setDepartamentoOperativo(
                buscarDepartamento(request.departamentoOperativoId()));

        if (request.experienciaAnios() != null) {
            perfil.setExperienciaAnios(request.experienciaAnios());
        }

        perfil.setDescripcion(request.descripcion());

        paseadorPerfilRepository.save(perfil);

        return convertirResponse(perfil);
    }

    public PaseadorResponse actualizar(
            Long id,
            ActualizarPaseadorRequest request) {

        PaseadorPerfil perfil = buscarPerfil(id);

        perfil.setDepartamentoOperativo(
                buscarDepartamento(request.departamentoOperativoId()));

        perfil.setExperienciaAnios(request.experienciaAnios());
        perfil.setDescripcion(request.descripcion());
        perfil.setDisponible(request.disponible());

        paseadorPerfilRepository.save(perfil);

        return convertirResponse(perfil);
    }

    public void eliminar(Long id) {
        PaseadorPerfil perfil = buscarPerfil(id);
        paseadorPerfilRepository.delete(perfil);
    }

    private PaseadorResponse convertirResponse(PaseadorPerfil perfil) {

        Long usuarioId = perfil.getUsuario().getId();

        Double promedio = calificacionRepository
                .calcularPromedioPorPaseador(usuarioId);

        Long cantidad = calificacionRepository
                .countByPaseadorId(usuarioId);

        return PaseadorResponse.desde(
                perfil,
                promedio,
                cantidad
        );
    }

    private PaseadorPerfil buscarPerfil(Long id) {
        return paseadorPerfilRepository.findById(id)
                .orElseThrow(() -> new RecursoNoEncontradoException(
                        "No existe un paseador con id " + id));
    }

    private Departamento buscarDepartamento(Long id) {
        return departamentoRepository.findById(id)
                .orElseThrow(() -> new RecursoNoEncontradoException(
                        "No existe un departamento con id " + id));
    }
}
