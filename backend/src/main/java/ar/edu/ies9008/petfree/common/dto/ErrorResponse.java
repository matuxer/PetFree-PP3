package ar.edu.ies9008.petfree.common.dto;

import java.time.LocalDateTime;

public record ErrorResponse(String codigo, String mensaje, LocalDateTime timestamp) {

    public ErrorResponse(String codigo, String mensaje) {
        this(codigo, mensaje, LocalDateTime.now());
    }
}
