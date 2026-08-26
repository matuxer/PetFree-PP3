package ar.edu.ies9008.petfree.paseador;

import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/paseadores")
public class PaseadorController {

    private final PaseadorService paseadorService;

    public PaseadorController(PaseadorService paseadorService) {
        this.paseadorService = paseadorService;
    }

    @GetMapping
    public List<PaseadorResponse> listar(@RequestParam(required = false) Long departamentoId) {
        return paseadorService.listar(departamentoId);
    }

    @GetMapping("/{id}")
    public PaseadorResponse buscarPorId(@PathVariable Long id) {
        return paseadorService.buscarPorId(id);
    }

    @PostMapping
    @PreAuthorize("hasRole('ADMIN')")
    @ResponseStatus(HttpStatus.CREATED)
    public PaseadorResponse crear(@Valid @RequestBody CrearPaseadorRequest request) {
        return paseadorService.crear(request);
    }

    @PutMapping("/{id}")
    @PreAuthorize("hasRole('ADMIN')")
    public PaseadorResponse actualizar(@PathVariable Long id, @Valid @RequestBody ActualizarPaseadorRequest request) {
        return paseadorService.actualizar(id, request);
    }

    @DeleteMapping("/{id}")
    @PreAuthorize("hasRole('ADMIN')")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void eliminar(@PathVariable Long id) {
        paseadorService.eliminar(id);
    }
}
