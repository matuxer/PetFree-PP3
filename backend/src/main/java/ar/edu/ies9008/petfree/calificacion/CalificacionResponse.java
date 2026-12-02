
package ar.edu.ies9008.petfree.calificacion;

import java.time.LocalDateTime;

public record CalificacionResponse(
    Long id,
    Long solicitudId,
    Long duenoId,
    String duenoNombre,
    Long paseadorId,
    String paseadorNombre,
    Short puntaje,
    String comentario,
    LocalDateTime createdAt
) {

    public static CalificacionResponse desde(Calificacion calificacion) {
        return new CalificacionResponse(
            calificacion.getId(),
            calificacion.getSolicitud().getId(),
            calificacion.getDueno().getId(),
            calificacion.getDueno().getNombre() + " " +
                calificacion.getDueno().getApellido(),
            calificacion.getPaseador().getId(),
            calificacion.getPaseador().getNombre() + " " +
                calificacion.getPaseador().getApellido(),
            calificacion.getPuntaje(),
            calificacion.getComentario(),
            calificacion.getCreatedAt()
        );
    }
}
