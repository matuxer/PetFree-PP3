package ar.edu.ies9008.petfree.mascota;

import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/mascotas")
@PreAuthorize("hasRole('DUENO')")
public class MascotaController {

    private final MascotaService mascotaService;

    public MascotaController(MascotaService mascotaService) {
        this.mascotaService = mascotaService;
    }

    @GetMapping
    public List<MascotaResponse> listar(@AuthenticationPrincipal Long usuarioId) {
        return mascotaService.listarPropias(usuarioId);
    }

    @GetMapping("/{id}")
    public MascotaResponse buscarPorId(@PathVariable Long id, @AuthenticationPrincipal Long usuarioId) {
        return mascotaService.buscarPorId(id, usuarioId);
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public MascotaResponse crear(@Valid @RequestBody MascotaRequest request, @AuthenticationPrincipal Long usuarioId) {
        return mascotaService.crear(request, usuarioId);
    }

    @PutMapping("/{id}")
    public MascotaResponse actualizar(@PathVariable Long id, @Valid @RequestBody MascotaRequest request,
                                      @AuthenticationPrincipal Long usuarioId) {
        return mascotaService.actualizar(id, request, usuarioId);
    }

    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void eliminar(@PathVariable Long id, @AuthenticationPrincipal Long usuarioId) {
        mascotaService.eliminar(id, usuarioId);
    }
}
