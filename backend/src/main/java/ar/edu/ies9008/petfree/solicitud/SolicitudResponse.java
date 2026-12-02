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
        BigDecimal duracionHoras,
        String direccion,
        LocalDateTime fechaHoraInicio,
        LocalDateTime iniciadoEn,
        LocalDateTime finalizadoEn,
        LocalDateTime createdAt,
        boolean calificada
) {

    public static SolicitudResponse desde(SolicitudServicio solicitud, boolean calificada) {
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
                solicitud.getDuracionHoras(),
                solicitud.getDireccion(),
                solicitud.getFechaHoraInicio(),
                solicitud.getIniciadoEn(),
                solicitud.getFinalizadoEn(),
                solicitud.getCreatedAt(),
                calificada
        );
    }
}
