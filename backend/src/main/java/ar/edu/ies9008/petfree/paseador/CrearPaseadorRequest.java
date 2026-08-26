package ar.edu.ies9008.petfree.paseador;

import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.PositiveOrZero;
import jakarta.validation.constraints.Size;

public record CrearPaseadorRequest(

        @NotNull(message = "El usuario es obligatorio")
        Long usuarioId,

        @NotNull(message = "El departamento operativo es obligatorio")
        Long departamentoOperativoId,

        @PositiveOrZero(message = "La experiencia no puede ser negativa")
        Integer experienciaAnios,

        @Size(max = 500, message = "La descripción no puede superar los 500 caracteres")
        String descripcion
) {
}
