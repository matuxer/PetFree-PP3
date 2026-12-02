package ar.edu.ies9008.petfree.paseador;

import ar.edu.ies9008.petfree.usuario.Usuario;

public record PaseadorResponse(
        Long id,
        Long usuarioId,
        String nombre,
        String apellido,
        String telefono,
        Long departamentoOperativoId,
        String departamentoOperativoNombre,
        int experienciaAnios,
        String descripcion,
        boolean disponible,
        Double promedioCalificaciones,
        Long cantidadCalificaciones
) {

    public static PaseadorResponse desde(
            PaseadorPerfil perfil,
            Double promedioCalificaciones,
            Long cantidadCalificaciones
    ) {
        Usuario usuario = perfil.getUsuario();

        return new PaseadorResponse(
                perfil.getId(),
                usuario.getId(),
                usuario.getNombre(),
                usuario.getApellido(),
                usuario.getTelefono(),
                perfil.getDepartamentoOperativo().getId(),
                perfil.getDepartamentoOperativo().getNombre(),
                perfil.getExperienciaAnios(),
                perfil.getDescripcion(),
                perfil.isDisponible(),
                promedioCalificaciones != null ? promedioCalificaciones : 0.0,
                cantidadCalificaciones != null ? cantidadCalificaciones : 0L
        );
    }
}
