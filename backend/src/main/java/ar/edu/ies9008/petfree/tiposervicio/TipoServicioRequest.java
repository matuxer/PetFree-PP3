package ar.edu.ies9008.petfree.tiposervicio;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

public record TipoServicioRequest(

        @NotBlank(message = "El código es obligatorio")
        @Size(max = 20, message = "El código no puede superar los 20 caracteres")
        String codigo,

        @NotBlank(message = "El nombre es obligatorio")
        @Size(max = 60, message = "El nombre no puede superar los 60 caracteres")
        String nombre,

        @NotNull(message = "Debe indicar si requiere dirección")
        Boolean requiereDireccion,

        @NotNull(message = "Debe indicar si requiere duración")
        Boolean requiereDuracion
) {
}
