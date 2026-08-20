package ar.edu.ies9008.petfree.tiposervicio;

public record TipoServicioResponse(
        Long id,
        String codigo,
        String nombre,
        boolean requiereDireccion,
        boolean requiereDuracion
) {

    public static TipoServicioResponse desde(TipoServicio tipoServicio) {
        return new TipoServicioResponse(
                tipoServicio.getId(),
                tipoServicio.getCodigo(),
                tipoServicio.getNombre(),
                tipoServicio.isRequiereDireccion(),
                tipoServicio.isRequiereDuracion()
        );
    }
}
