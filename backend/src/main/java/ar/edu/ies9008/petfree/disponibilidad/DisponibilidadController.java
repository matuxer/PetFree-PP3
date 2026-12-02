package ar.edu.ies9008.petfree.disponibilidad;

import jakarta.validation.Valid;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.YearMonth;
import java.util.List;

/**
 * Ojo con el id: en estas rutas {paseadorId} es el id del USUARIO paseador (el "usuarioId" de
 * PaseadorResponse), el mismo que usan las solicitudes. No es el id del perfil.
 */
@RestController
@RequestMapping("/api/paseadores")
public class DisponibilidadController {

    private final DisponibilidadService disponibilidadService;

    public DisponibilidadController(DisponibilidadService disponibilidadService) {
        this.disponibilidadService = disponibilidadService;
    }

    @GetMapping("/{paseadorId}/disponibilidad")
    public List<FranjaResponse> listar(@PathVariable Long paseadorId) {
        return disponibilidadService.listar(paseadorId);
    }

    @PutMapping("/me/disponibilidad")
    @PreAuthorize("hasRole('PASEADOR')")
    public List<FranjaResponse> reemplazar(@Valid @RequestBody DisponibilidadRequest request,
                                           @AuthenticationPrincipal Long usuarioId) {
        return disponibilidadService.reemplazar(usuarioId, request);
    }

    @GetMapping("/{paseadorId}/horarios-libres")
    public List<String> horariosLibres(@PathVariable Long paseadorId,
                                       @RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate fecha,
                                       @RequestParam(defaultValue = "1") BigDecimal duracion) {
        return disponibilidadService.horariosLibres(paseadorId, fecha, duracion);
    }

    @GetMapping("/{paseadorId}/dias-disponibles")
    public DiasDisponiblesResponse diasDisponibles(@PathVariable Long paseadorId,
                                        @RequestParam @DateTimeFormat(pattern = "yyyy-MM") YearMonth mes,
                                        @RequestParam(defaultValue = "1") BigDecimal duracion) {
        return disponibilidadService.diasDisponibles(paseadorId, mes, duracion);
    }
}
