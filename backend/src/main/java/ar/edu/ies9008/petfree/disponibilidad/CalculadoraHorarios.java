package ar.edu.ies9008.petfree.disponibilidad;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.LocalTime;
import java.util.ArrayList;
import java.util.List;
import java.util.TreeSet;

/**
 * Reglas de cálculo de horarios, sin base de datos ni Spring: reciben datos simples y devuelven
 * un resultado. Así la lógica se puede leer (y probar) sola, y vive en un único lugar.
 */
final class CalculadoraHorarios {

    /** Los turnos se ofrecen cada 30 minutos. */
    static final int PASO_MINUTOS = 30;

    /** Franja de atención de un paseador en un día de la semana (por ejemplo, 09:00 a 13:00). */
    record Franja(LocalTime desde, LocalTime hasta) {
    }

    private CalculadoraHorarios() {
    }

    /** El turno tiene que entrar completo dentro de una misma franja. */
    static boolean cabeEnAlgunaFranja(List<Franja> franjas, LocalTime inicio, LocalTime fin) {
        for (Franja franja : franjas) {
            if (!inicio.isBefore(franja.desde()) && !fin.isAfter(franja.hasta())) {
                return true;
            }
        }
        return false;
    }

    /**
     * Horas de inicio posibles para un turno de la duración indicada: recorre cada franja del día
     * en pasos de 30 minutos y descarta los horarios que ya pasaron.
     * (Que el día esté bloqueado —domingo, feriado, paseador ocupado— se decide antes, en el service.)
     */
    static List<LocalTime> horariosLibres(List<Franja> franjasDelDia, LocalDate fecha, long duracionMinutos,
                                          LocalDateTime ahora) {
        // TreeSet: sin repetidos y ordenados por hora.
        TreeSet<LocalTime> libres = new TreeSet<>();

        for (Franja franja : franjasDelDia) {
            // Se trabaja con "minutos desde las 00:00" para no tener problemas al pasar la medianoche.
            int desde = franja.desde().toSecondOfDay() / 60;
            int hasta = franja.hasta().toSecondOfDay() / 60;

            for (int minuto = desde; minuto + duracionMinutos <= hasta; minuto += PASO_MINUTOS) {
                LocalDateTime inicio = fecha.atTime(minuto / 60, minuto % 60);
                if (inicio.isAfter(ahora)) {
                    libres.add(inicio.toLocalTime());
                }
            }
        }
        return new ArrayList<>(libres);
    }
}
