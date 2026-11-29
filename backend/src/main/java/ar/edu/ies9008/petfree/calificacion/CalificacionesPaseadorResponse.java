
package ar.edu.ies9008.petfree.calificacion;

import java.util.List;

public record CalificacionesPaseadorResponse(
        Long paseadorId,
        Double promedio,
        Long cantidad,
        List<CalificacionResponse> calificaciones
) {}
