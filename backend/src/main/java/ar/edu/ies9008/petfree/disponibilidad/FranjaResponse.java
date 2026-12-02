package ar.edu.ies9008.petfree.disponibilidad;

public record FranjaResponse(
        Long id,
        int diaSemana,
        String horaDesde,
        String horaHasta
) {

    // Las horas viajan como texto "HH:mm" (LocalTime.toString() omite los segundos cuando son cero).
    public static FranjaResponse desde(DisponibilidadPaseador franja) {
        return new FranjaResponse(
                franja.getId(),
                franja.getDiaSemana(),
                franja.getHoraDesde().toString(),
                franja.getHoraHasta().toString()
        );
    }
}
