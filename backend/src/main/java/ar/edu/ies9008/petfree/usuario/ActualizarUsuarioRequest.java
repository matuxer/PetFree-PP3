package ar.edu.ies9008.petfree.usuario;

import jakarta.validation.constraints.*;

public record ActualizarUsuarioRequest(

        @NotBlank(message = "El nombre es obligatorio")
        @Size(max = 80, message = "El nombre no puede superar los 80 caracteres")
        String nombre,

        @NotBlank(message = "El apellido es obligatorio")
        @Size(max = 80, message = "El apellido no puede superar los 80 caracteres")
        String apellido,

        @Pattern(regexp = "^\\+?[0-9][0-9 ()-]{5,39}$", message = "El teléfono no tiene un formato válido")
        String telefono,

        @NotNull(message = "El departamento es obligatorio")
        Long departamentoId
) {
}
