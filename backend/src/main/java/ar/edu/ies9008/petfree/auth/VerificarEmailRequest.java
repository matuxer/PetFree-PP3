package ar.edu.ies9008.petfree.auth;

import jakarta.validation.constraints.NotBlank;

public record VerificarEmailRequest(
        @NotBlank(message = "El token es obligatorio")
        String token
) {
}
