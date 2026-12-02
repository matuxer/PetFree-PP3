package ar.edu.ies9008.petfree.usuario;

import java.time.LocalDateTime;

public record UsuarioResponse(
        Long id,
        String nombre,
        String apellido,
        String email,
        String telefono,
        Rol rol,
        Long departamentoId,
        String departamentoNombre,
        boolean activo,
        boolean emailVerificado,
        LocalDateTime createdAt
) {

    public static UsuarioResponse desde(Usuario usuario) {
        return new UsuarioResponse(
                usuario.getId(),
                usuario.getNombre(),
                usuario.getApellido(),
                usuario.getEmail(),
                usuario.getTelefono(),
                usuario.getRol(),
                usuario.getDepartamento().getId(),
                usuario.getDepartamento().getNombre(),
                usuario.isActivo(),
                usuario.isEmailVerificado(),
                usuario.getCreatedAt()
        );
    }
}
