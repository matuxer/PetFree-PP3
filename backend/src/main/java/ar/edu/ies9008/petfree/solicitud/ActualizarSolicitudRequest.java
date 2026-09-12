package ar.edu.ies9008.petfree.solicitud;

import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.Size;

import java.math.BigDecimal;

public record ActualizarSolicitudRequest(

        @DecimalMin(value = "0.0", inclusive = false, message = "La duración debe ser mayor a 0")
        BigDecimal duracionHoras,

        @Size(max = 200, message = "La dirección no puede superar los 200 caracteres")
        String direccion
) {
}
