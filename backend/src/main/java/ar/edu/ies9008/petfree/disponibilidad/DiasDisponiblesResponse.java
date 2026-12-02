package ar.edu.ies9008.petfree.disponibilidad;

import java.util.List;

/**
 * Datos para dibujar un mes del calendario del dueño.
 *
 * @param reservaDesde  primer día en que se puede reservar (hoy)
 * @param reservaHasta  último día en que se puede reservar (hoy + 60 días)
 * @param disponibles   fechas del mes con al menos un horario libre
 * @param bloqueados    domingos, feriados y días en que el paseador ya tiene una solicitud
 *                      (solo los que caen dentro de la ventana de reserva)
 */
public record DiasDisponiblesResponse(
        String reservaDesde,
        String reservaHasta,
        List<String> disponibles,
        List<DiaBloqueado> bloqueados
) {
}
