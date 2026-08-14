package ar.edu.ies9008.petfree.usuario;

import ar.edu.ies9008.petfree.paseador.PerfilPaseadorRequest;
import jakarta.validation.Valid;
import jakarta.validation.constraints.*;

public record CrearUsuarioRequest(

        @NotBlank(message = "El nombre es obligatorio")
        @Size(max = 80, message = "El nombre no puede superar los 80 caracteres")
        String nombre,

        @NotBlank(message = "El apellido es obligatorio")
        @Size(max = 80, message = "El apellido no puede superar los 80 caracteres")
        String apellido,

        @NotBlank(message = "El email es obligatorio")
        @Email(regexp = "^[^@\\s]+@[^@\\s]+\\.[^@\\s]+$", message = "El email no tiene un formato válido")
        @Size(max = 160, message = "El email no puede superar los 160 caracteres")
        String email,

        @NotBlank(message = "La contraseña es obligatoria")
        @Size(min = 8, max = 72, message = "La contraseña debe tener entre 8 y 72 caracteres")
        String password,

        @Pattern(regexp = "^\\+?[0-9][0-9 ()-]{5,39}$", message = "El teléfono no tiene un formato válido")
        String telefono,

        @NotNull(message = "El rol es obligatorio")
        Rol rol,

        @NotNull(message = "El departamento es obligatorio")
        Long departamentoId,

        @Valid
        PerfilPaseadorRequest perfilPaseador
) {
}
