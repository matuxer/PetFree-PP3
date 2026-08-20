package ar.edu.ies9008.petfree.tiposervicio;

import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/tipos-servicio")
public class TipoServicioController {

    private final TipoServicioService tipoServicioService;

    public TipoServicioController(TipoServicioService tipoServicioService) {
        this.tipoServicioService = tipoServicioService;
    }

    @GetMapping
    public List<TipoServicioResponse> listar() {
        return tipoServicioService.listar();
    }

    @GetMapping("/{id}")
    public TipoServicioResponse buscarPorId(@PathVariable Long id) {
        return tipoServicioService.buscarPorId(id);
    }

    @PostMapping
    @PreAuthorize("hasRole('ADMIN')")
    @ResponseStatus(HttpStatus.CREATED)
    public TipoServicioResponse crear(@Valid @RequestBody TipoServicioRequest request) {
        return tipoServicioService.crear(request);
    }

    @PutMapping("/{id}")
    @PreAuthorize("hasRole('ADMIN')")
    public TipoServicioResponse actualizar(@PathVariable Long id, @Valid @RequestBody TipoServicioRequest request) {
        return tipoServicioService.actualizar(id, request);
    }

    @DeleteMapping("/{id}")
    @PreAuthorize("hasRole('ADMIN')")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void eliminar(@PathVariable Long id) {
        tipoServicioService.eliminar(id);
    }
}
