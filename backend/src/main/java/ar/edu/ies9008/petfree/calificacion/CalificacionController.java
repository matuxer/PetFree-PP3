
package ar.edu.ies9008.petfree.calificacion;

import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/calificaciones")
public class CalificacionController {

    private final CalificacionService calificacionService;

    public CalificacionController(CalificacionService calificacionService) {
        this.calificacionService = calificacionService;
    }

    @PostMapping("/solicitud/{solicitudId}")
    @PreAuthorize("hasRole('DUENO')")
    @ResponseStatus(HttpStatus.CREATED)
    public CalificacionResponse crear(
            @PathVariable Long solicitudId,
            @Valid @RequestBody CrearCalificacionRequest request,
            @AuthenticationPrincipal Long usuarioId
    ) {
        return calificacionService.crear(
                solicitudId,
                usuarioId,
                request
        );
    }

    @GetMapping("/paseador/{paseadorId}")
    public CalificacionesPaseadorResponse listarPorPaseador(
            @PathVariable Long paseadorId
    ) {
        return calificacionService.listarPorPaseador(paseadorId);
    }
}
