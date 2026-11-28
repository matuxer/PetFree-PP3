package ar.edu.ies9008.petfree.disponibilidad;

public record DiaBloqueado(
        String fecha,
        TipoBloqueo tipo,
        String motivo
) {
}
