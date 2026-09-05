package ar.edu.ies9008.petfree.mascota;

import java.time.LocalDateTime;

public record MascotaResponse(
        Long id,
        String nombre,
        Especie especie,
        String raza,
        Integer edadAnios,
        String observaciones,
        LocalDateTime createdAt
) {

    public static MascotaResponse desde(Mascota mascota) {
        return new MascotaResponse(
                mascota.getId(),
                mascota.getNombre(),
                mascota.getEspecie(),
                mascota.getRaza(),
                mascota.getEdadAnios(),
                mascota.getObservaciones(),
                mascota.getCreatedAt()
        );
    }
}
