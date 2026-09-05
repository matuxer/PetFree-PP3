package ar.edu.ies9008.petfree.mascota;

import ar.edu.ies9008.petfree.common.exception.AccesoDenegadoException;
import ar.edu.ies9008.petfree.common.exception.RecursoNoEncontradoException;
import ar.edu.ies9008.petfree.usuario.Usuario;
import ar.edu.ies9008.petfree.usuario.UsuarioRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.ArrayList;
import java.util.List;

@Service
@Transactional
public class MascotaService {

    private final MascotaRepository mascotaRepository;
    private final UsuarioRepository usuarioRepository;

    public MascotaService(MascotaRepository mascotaRepository, UsuarioRepository usuarioRepository) {
        this.mascotaRepository = mascotaRepository;
        this.usuarioRepository = usuarioRepository;
    }

    public List<MascotaResponse> listarPropias(Long duenoId) {
        List<MascotaResponse> respuesta = new ArrayList<>();
        for (Mascota mascota : mascotaRepository.findByDuenoIdOrderByNombreAsc(duenoId)) {
            respuesta.add(MascotaResponse.desde(mascota));
        }
        return respuesta;
    }

    public MascotaResponse buscarPorId(Long id, Long duenoId) {
        return MascotaResponse.desde(buscarMascotaPropia(id, duenoId));
    }

    public MascotaResponse crear(MascotaRequest request, Long duenoId) {
        Usuario dueno = usuarioRepository.findById(duenoId)
                .orElseThrow(() -> new RecursoNoEncontradoException("No existe un usuario con id " + duenoId));

        Mascota mascota = new Mascota();
        mascota.setDueno(dueno);
        mascota.setNombre(request.nombre());
        mascota.setEspecie(request.especie());
        mascota.setRaza(request.raza());
        mascota.setEdadAnios(request.edadAnios());
        mascota.setObservaciones(request.observaciones());
        mascotaRepository.save(mascota);
        return MascotaResponse.desde(mascota);
    }

    public MascotaResponse actualizar(Long id, MascotaRequest request, Long duenoId) {
        Mascota mascota = buscarMascotaPropia(id, duenoId);
        mascota.setNombre(request.nombre());
        mascota.setEspecie(request.especie());
        mascota.setRaza(request.raza());
        mascota.setEdadAnios(request.edadAnios());
        mascota.setObservaciones(request.observaciones());
        mascotaRepository.save(mascota);
        return MascotaResponse.desde(mascota);
    }

    public void eliminar(Long id, Long duenoId) {
        Mascota mascota = buscarMascotaPropia(id, duenoId);
        mascotaRepository.delete(mascota);
    }

    private Mascota buscarMascotaPropia(Long id, Long duenoId) {
        Mascota mascota = mascotaRepository.findById(id)
                .orElseThrow(() -> new RecursoNoEncontradoException("No existe una mascota con id " + id));
        if (!mascota.getDueno().getId().equals(duenoId)) {
            throw new AccesoDenegadoException("La mascota no pertenece al usuario autenticado");
        }
        return mascota;
    }
}
