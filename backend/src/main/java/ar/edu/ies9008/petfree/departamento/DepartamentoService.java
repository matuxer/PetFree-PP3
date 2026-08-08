package ar.edu.ies9008.petfree.departamento;

import ar.edu.ies9008.petfree.common.exception.RecursoNoEncontradoException;
import ar.edu.ies9008.petfree.common.exception.ReglaNegocioException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.ArrayList;
import java.util.List;

@Service
@Transactional
public class DepartamentoService {

    private final DepartamentoRepository departamentoRepository;

    public DepartamentoService(DepartamentoRepository departamentoRepository) {
        this.departamentoRepository = departamentoRepository;
    }

    public List<DepartamentoResponse> listar() {
        List<DepartamentoResponse> respuesta = new ArrayList<>();
        for (Departamento departamento : departamentoRepository.findAllByOrderByNombreAsc()) {
            respuesta.add(DepartamentoResponse.desde(departamento));
        }
        return respuesta;
    }

    public DepartamentoResponse buscarPorId(Long id) {
        return DepartamentoResponse.desde(buscarDepartamento(id));
    }

    public DepartamentoResponse crear(DepartamentoRequest request) {
        if (departamentoRepository.existsByNombreIgnoreCase(request.nombre())) {
            throw new ReglaNegocioException("Ya existe un departamento con ese nombre");
        }
        Departamento departamento = new Departamento();
        departamento.setNombre(request.nombre());
        departamentoRepository.save(departamento);
        return DepartamentoResponse.desde(departamento);
    }

    public DepartamentoResponse actualizar(Long id, DepartamentoRequest request) {
        Departamento departamento = buscarDepartamento(id);
        departamento.setNombre(request.nombre());
        departamentoRepository.save(departamento);
        return DepartamentoResponse.desde(departamento);
    }

    public void eliminar(Long id) {
        Departamento departamento = buscarDepartamento(id);
        departamentoRepository.delete(departamento);
    }

    private Departamento buscarDepartamento(Long id) {
        return departamentoRepository.findById(id)
                .orElseThrow(() -> new RecursoNoEncontradoException("No existe un departamento con id " + id));
    }
}
