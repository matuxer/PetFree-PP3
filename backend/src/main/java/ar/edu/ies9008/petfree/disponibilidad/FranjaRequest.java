package ar.edu.ies9008.petfree.disponibilidad;

import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotNull;

import java.time.LocalTime;

public record FranjaRequest(

        @NotNull(message = "El día de la semana es obligatorio")
        @Min(value = 1, message = "El día de la semana debe estar entre 1 (lunes) y 7 (domingo)")
        @Max(value = 7, message = "El día de la semana debe estar entre 1 (lunes) y 7 (domingo)")
        Integer diaSemana,

        @NotNull(message = "La hora de inicio es obligatoria")
        LocalTime horaDesde,

        @NotNull(message = "La hora de fin es obligatoria")
        LocalTime horaHasta
) {
}
