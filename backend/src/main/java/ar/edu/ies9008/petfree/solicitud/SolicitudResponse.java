
package ar.edu.ies9008.petfree.solicitud;

import java.math.BigDecimal;
import java.time.LocalDateTime;

public record SolicitudResponse(
        Long id,
        Long duenoId,
        String duenoNombre,
        Long paseadorId,
        String paseadorNombre,
        Long mascotaId,
        String mascotaNombre,
        Long tipoServicioId,
        String tipoServicioCodigo,
        String tipoServicioNombre,
        EstadoSolicitud estado,
        LocalDateTime iniciadoEn,
        LocalDateTime finalizadoEn,
        BigDecimal duracionHoras,
        String direccion,
        LocalDateTime createdAt,
        boolean calificada
) {

    public static SolicitudResponse desde(
            SolicitudServicio solicitud,
            boolean calificada
    ) {
        return new SolicitudResponse(
                solicitud.getId(),
                solicitud.getDueno().getId(),
                solicitud.getDueno().getNombre() + " " + solicitud.getDueno().getApellido(),
                solicitud.getPaseador() != null ? solicitud.getPaseador().getId() : null,
                solicitud.getPaseador() != null
                        ? solicitud.getPaseador().getNombre() + " " + solicitud.getPaseador().getApellido()
                        : null,
                solicitud.getMascota().getId(),
                solicitud.getMascota().getNombre(),
                solicitud.getTipoServicio().getId(),
                solicitud.getTipoServicio().getCodigo(),
                solicitud.getTipoServicio().getNombre(),
                solicitud.getEstado(),
                solicitud.getIniciadoEn(),
                solicitud.getFinalizadoEn(),
                solicitud.getDuracionHoras(),
                solicitud.getDireccion(),
                solicitud.getCreatedAt(),
                calificada
        );
    }
}
