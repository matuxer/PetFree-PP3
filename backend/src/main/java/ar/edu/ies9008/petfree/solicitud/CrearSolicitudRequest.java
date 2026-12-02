package ar.edu.ies9008.petfree.solicitud;

import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

import java.math.BigDecimal;
import java.time.LocalDateTime;

public record CrearSolicitudRequest(

        @NotNull(message = "El paseador es obligatorio")
        Long paseadorId,

        @NotNull(message = "La mascota es obligatoria")
        Long mascotaId,

        @NotNull(message = "El tipo de servicio es obligatorio")
        Long tipoServicioId,

        @DecimalMin(value = "0.0", inclusive = false, message = "La duración debe ser mayor a 0")
        BigDecimal duracionHoras,

        @Size(max = 200, message = "La dirección no puede superar los 200 caracteres")
        String direccion,

        // Hora local de Mendoza, sin zona: "2026-12-03T10:00". Que sea futura se controla en el
        // service con el reloj de Mendoza (@Future usaría el reloj del servidor, que está en UTC).
        @NotNull(message = "La fecha y hora del turno son obligatorias")
        LocalDateTime fechaHoraInicio
) {
}
