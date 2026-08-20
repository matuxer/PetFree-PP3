package ar.edu.ies9008.petfree.tiposervicio;

import ar.edu.ies9008.petfree.common.exception.RecursoNoEncontradoException;
import ar.edu.ies9008.petfree.common.exception.ReglaNegocioException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.ArrayList;
import java.util.List;

@Service
@Transactional
public class TipoServicioService {

    private final TipoServicioRepository tipoServicioRepository;

    public TipoServicioService(TipoServicioRepository tipoServicioRepository) {
        this.tipoServicioRepository = tipoServicioRepository;
    }

    public List<TipoServicioResponse> listar() {
        List<TipoServicioResponse> respuesta = new ArrayList<>();
        for (TipoServicio tipoServicio : tipoServicioRepository.findAllByOrderByIdAsc()) {
            respuesta.add(TipoServicioResponse.desde(tipoServicio));
        }
        return respuesta;
    }

    public TipoServicioResponse buscarPorId(Long id) {
        return TipoServicioResponse.desde(buscarTipoServicio(id));
    }

    public TipoServicioResponse crear(TipoServicioRequest request) {
        if (tipoServicioRepository.existsByCodigo(request.codigo())) {
            throw new ReglaNegocioException("Ya existe un tipo de servicio con ese código");
        }
        TipoServicio tipoServicio = new TipoServicio();
        tipoServicio.setCodigo(request.codigo());
        tipoServicio.setNombre(request.nombre());
        tipoServicio.setRequiereDireccion(request.requiereDireccion());
        tipoServicio.setRequiereDuracion(request.requiereDuracion());
        tipoServicioRepository.save(tipoServicio);
        return TipoServicioResponse.desde(tipoServicio);
    }

    public TipoServicioResponse actualizar(Long id, TipoServicioRequest request) {
        TipoServicio tipoServicio = buscarTipoServicio(id);
        tipoServicio.setCodigo(request.codigo());
        tipoServicio.setNombre(request.nombre());
        tipoServicio.setRequiereDireccion(request.requiereDireccion());
        tipoServicio.setRequiereDuracion(request.requiereDuracion());
        tipoServicioRepository.save(tipoServicio);
        return TipoServicioResponse.desde(tipoServicio);
    }

    public void eliminar(Long id) {
        TipoServicio tipoServicio = buscarTipoServicio(id);
        tipoServicioRepository.delete(tipoServicio);
    }

    private TipoServicio buscarTipoServicio(Long id) {
        return tipoServicioRepository.findById(id)
                .orElseThrow(() -> new RecursoNoEncontradoException("No existe un tipo de servicio con id " + id));
    }
}
