package ar.edu.ies9008.petfree.disponibilidad;

import java.time.LocalDate;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.concurrent.ConcurrentHashMap;

/**
 * Días en los que no se atiende además de los domingos: feriados nacionales (Ley 27.399),
 * días no laborables y el feriado provincial de Mendoza.
 *
 * Los feriados fijos y los trasladables se CALCULAN para cualquier año. Lo único que hay que
 * cargar a mano cada año son los "días no laborables con fines turísticos" (los puentes): los
 * fija el Poder Ejecutivo por resolución y no se pueden deducir. Ver PUENTES_TURISTICOS.
 */
final class Feriados {

    private static final String NOMBRE_PUENTE = "Día no laborable con fines turísticos";

    /**
     * Puentes turísticos por año. 2026: Resolución 164/2025 de la Jefatura de Gabinete.
     * 2027: todavía no fueron fijados; cuando se publique la resolución, agregar acá sus fechas.
     */
    private static final Map<Integer, List<LocalDate>> PUENTES_TURISTICOS = Map.of(
            2026, List.of(LocalDate.of(2026, 3, 23), LocalDate.of(2026, 7, 10), LocalDate.of(2026, 12, 7))
    );

    // Se calcula una vez por año y se guarda.
    private static final Map<Integer, Map<LocalDate, String>> POR_ANIO = new ConcurrentHashMap<>();

    private Feriados() {
    }

    /** Nombre del feriado o día no laborable de esa fecha, si lo hay. */
    static Optional<String> nombreDe(LocalDate fecha) {
        Map<LocalDate, String> delAnio = POR_ANIO.computeIfAbsent(fecha.getYear(), Feriados::calcular);
        return Optional.ofNullable(delAnio.get(fecha));
    }

    private static Map<LocalDate, String> calcular(int anio) {
        // putIfAbsent: si dos días caen en la misma fecha, queda el primero (los feriados van antes).
        Map<LocalDate, String> feriados = new HashMap<>();
        LocalDate pascua = pascua(anio);

        // Inamovibles
        feriados.putIfAbsent(LocalDate.of(anio, 1, 1), "Año Nuevo");
        feriados.putIfAbsent(pascua.minusDays(48), "Carnaval");
        feriados.putIfAbsent(pascua.minusDays(47), "Carnaval");
        feriados.putIfAbsent(LocalDate.of(anio, 3, 24), "Día Nacional de la Memoria por la Verdad y la Justicia");
        feriados.putIfAbsent(LocalDate.of(anio, 4, 2), "Día del Veterano y de los Caídos en la Guerra de Malvinas");
        feriados.putIfAbsent(pascua.minusDays(2), "Viernes Santo");
        feriados.putIfAbsent(LocalDate.of(anio, 5, 1), "Día del Trabajador");
        feriados.putIfAbsent(LocalDate.of(anio, 5, 25), "Día de la Revolución de Mayo");
        feriados.putIfAbsent(LocalDate.of(anio, 6, 20), "Paso a la Inmortalidad del General Manuel Belgrano");
        feriados.putIfAbsent(LocalDate.of(anio, 7, 9), "Día de la Independencia");
        feriados.putIfAbsent(LocalDate.of(anio, 12, 8), "Inmaculada Concepción de María");
        feriados.putIfAbsent(LocalDate.of(anio, 12, 25), "Navidad");

        // Trasladables
        feriados.putIfAbsent(trasladar(LocalDate.of(anio, 6, 17)), "Paso a la Inmortalidad del General Güemes");
        feriados.putIfAbsent(trasladar(LocalDate.of(anio, 8, 17)), "Paso a la Inmortalidad del General San Martín");
        feriados.putIfAbsent(trasladar(LocalDate.of(anio, 10, 12)), "Día del Respeto a la Diversidad Cultural");
        feriados.putIfAbsent(trasladar(LocalDate.of(anio, 11, 20)), "Día de la Soberanía Nacional");

        // Provincial de Mendoza (Ley 4.081): es inamovible, no se traslada.
        feriados.putIfAbsent(LocalDate.of(anio, 7, 25), "Día del Santo Patrono Santiago (Mendoza)");

        // Días no laborables
        for (LocalDate puente : PUENTES_TURISTICOS.getOrDefault(anio, List.of())) {
            feriados.putIfAbsent(puente, NOMBRE_PUENTE);
        }
        feriados.putIfAbsent(pascua.minusDays(3), "Jueves Santo (día no laborable)");

        return feriados;
    }

    /**
     * Regla de la Ley 27.399 para los feriados trasladables: si caen martes o miércoles pasan al
     * lunes anterior; si caen jueves o viernes, al lunes siguiente; sábado, domingo y lunes no se mueven.
     */
    static LocalDate trasladar(LocalDate fecha) {
        return switch (fecha.getDayOfWeek()) {
            case TUESDAY -> fecha.minusDays(1);
            case WEDNESDAY -> fecha.minusDays(2);
            case THURSDAY -> fecha.plusDays(4);
            case FRIDAY -> fecha.plusDays(3);
            default -> fecha;
        };
    }

    /** Domingo de Pascua (algoritmo gregoriano anónimo, también llamado de Meeus/Jones/Butcher). */
    static LocalDate pascua(int anio) {
        int a = anio % 19;
        int b = anio / 100;
        int c = anio % 100;
        int d = b / 4;
        int e = b % 4;
        int f = (b + 8) / 25;
        int g = (b - f + 1) / 3;
        int h = (19 * a + b - d - g + 15) % 30;
        int i = c / 4;
        int k = c % 4;
        int l = (32 + 2 * e + 2 * i - h - k) % 7;
        int m = (a + 11 * h + 22 * l) / 451;
        int mes = (h + l - 7 * m + 114) / 31;
        int dia = ((h + l - 7 * m + 114) % 31) + 1;
        return LocalDate.of(anio, mes, dia);
    }
}
