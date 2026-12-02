package ar.edu.ies9008.petfree.disponibilidad;

import ar.edu.ies9008.petfree.common.exception.RecursoNoEncontradoException;
import ar.edu.ies9008.petfree.common.exception.ReglaNegocioException;
import ar.edu.ies9008.petfree.disponibilidad.CalculadoraHorarios.Franja;
import ar.edu.ies9008.petfree.paseador.PaseadorPerfilRepository;
import ar.edu.ies9008.petfree.solicitud.EstadoSolicitud;
import ar.edu.ies9008.petfree.solicitud.SolicitudServicio;
import ar.edu.ies9008.petfree.solicitud.SolicitudServicioRepository;
import ar.edu.ies9008.petfree.usuario.Rol;
import ar.edu.ies9008.petfree.usuario.Usuario;
import ar.edu.ies9008.petfree.usuario.UsuarioRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.Clock;
import java.time.DayOfWeek;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.LocalTime;
import java.time.YearMonth;
import java.time.format.TextStyle;
import java.time.temporal.ChronoUnit;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.HashMap;
import java.util.HashSet;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Optional;
import java.util.Set;

@Service
@Transactional
public class DisponibilidadService {

    // Los servicios sin duración (peluquería, veterinaria) ocupan 1 hora en la agenda.
    private static final BigDecimal DURACION_POR_DEFECTO_HORAS = BigDecimal.ONE;
    private static final BigDecimal DURACION_MAXIMA_HORAS = new BigDecimal("2");
    private static final BigDecimal MINUTOS_POR_HORA = new BigDecimal("60");

    /** Solo se pueden pedir turnos dentro de los próximos 60 días (contando hoy). */
    static final int HORIZONTE_DIAS = 60;

    // Regla "un día, una solicitud": al PEDIR un turno, cualquier solicitud viva del paseador ese
    // día bloquea el día completo. Solo se descartan las canceladas o rechazadas.
    private static final List<EstadoSolicitud> ESTADOS_QUE_BLOQUEAN_EL_DIA = List.of(
            EstadoSolicitud.PENDIENTE_PASEADOR,
            EstadoSolicitud.ACEPTADO_PASEADOR,
            EstadoSolicitud.CONFIRMADO_DUENO,
            EstadoSolicitud.EN_CURSO,
            EstadoSolicitud.FINALIZADO
    );

    // Al ACEPTAR solo cuentan los paseos a los que el paseador ya se comprometió: otra solicitud
    // todavía pendiente ese día no puede impedirle aceptar ésta.
    private static final List<EstadoSolicitud> ESTADOS_COMPROMETIDOS = List.of(
            EstadoSolicitud.ACEPTADO_PASEADOR,
            EstadoSolicitud.CONFIRMADO_DUENO,
            EstadoSolicitud.EN_CURSO,
            EstadoSolicitud.FINALIZADO
    );

    private final DisponibilidadRepository disponibilidadRepository;
    private final UsuarioRepository usuarioRepository;
    private final PaseadorPerfilRepository paseadorPerfilRepository;
    private final SolicitudServicioRepository solicitudRepository;
    private final Clock reloj;

    public DisponibilidadService(DisponibilidadRepository disponibilidadRepository, UsuarioRepository usuarioRepository,
                                 PaseadorPerfilRepository paseadorPerfilRepository,
                                 SolicitudServicioRepository solicitudRepository, Clock reloj) {
        this.disponibilidadRepository = disponibilidadRepository;
        this.usuarioRepository = usuarioRepository;
        this.paseadorPerfilRepository = paseadorPerfilRepository;
        this.solicitudRepository = solicitudRepository;
        this.reloj = reloj;
    }

    // ---------- Franjas semanales ----------

    public List<FranjaResponse> listar(Long paseadorId) {
        buscarPaseador(paseadorId);
        return convertir(disponibilidadRepository.findByPaseadorIdOrderByDiaSemanaAscHoraDesdeAsc(paseadorId));
    }

    /** Reemplaza TODAS las franjas del paseador por la lista recibida. */
    public List<FranjaResponse> reemplazar(Long paseadorId, DisponibilidadRequest request) {
        Usuario paseador = buscarPaseador(paseadorId);

        List<DisponibilidadPaseador> nuevas = new ArrayList<>();
        for (FranjaRequest franja : request.franjas()) {
            if (franja.diaSemana() == DayOfWeek.SUNDAY.getValue()) {
                throw new ReglaNegocioException("Los domingos no se atiende: no se pueden cargar franjas ese día");
            }

            // Los turnos se ofrecen en minutos: se descartan los segundos.
            LocalTime desde = franja.horaDesde().truncatedTo(ChronoUnit.MINUTES);
            LocalTime hasta = franja.horaHasta().truncatedTo(ChronoUnit.MINUTES);
            if (!desde.isBefore(hasta)) {
                throw new ReglaNegocioException("El " + nombreDia(franja.diaSemana())
                        + ": la hora de inicio tiene que ser anterior a la hora de fin");
            }

            DisponibilidadPaseador entidad = new DisponibilidadPaseador();
            entidad.setPaseador(paseador);
            entidad.setDiaSemana(franja.diaSemana().shortValue());
            entidad.setHoraDesde(desde);
            entidad.setHoraHasta(hasta);
            nuevas.add(entidad);
        }

        validarSinFranjasSuperpuestas(nuevas);

        disponibilidadRepository.eliminarPorPaseador(paseadorId);
        return convertir(disponibilidadRepository.saveAll(nuevas));
    }

    // ---------- Consultas para el calendario del dueño ----------

    /** Horas de inicio libres ("09:00", "09:30", ...) de un paseador en una fecha. */
    public List<String> horariosLibres(Long paseadorId, LocalDate fecha, BigDecimal duracionHoras) {
        buscarPaseador(paseadorId);
        long minutos = minutosDeConsulta(duracionHoras);
        if (!paseadorEstaDisponible(paseadorId) || !dentroDelHorizonte(fecha)) {
            return List.of();
        }

        Set<LocalDate> diasOcupados = diasConSolicitud(paseadorId, fecha, fecha.plusDays(1), ESTADOS_QUE_BLOQUEAN_EL_DIA, null);
        if (bloqueoDe(fecha, diasOcupados).isPresent()) {
            return List.of();
        }

        List<String> respuesta = new ArrayList<>();
        for (LocalTime hora : CalculadoraHorarios.horariosLibres(
                franjasDelDia(paseadorId, fecha), fecha, minutos, LocalDateTime.now(reloj))) {
            respuesta.add(hora.toString());
        }
        return respuesta;
    }

    /**
     * Un mes del calendario: qué días tienen horarios libres y cuáles están bloqueados (y por qué).
     * Solo aparecen los días dentro de la ventana de reserva (de hoy a hoy + 60 días).
     */
    public DiasDisponiblesResponse diasDisponibles(Long paseadorId, YearMonth mes, BigDecimal duracionHoras) {
        buscarPaseador(paseadorId);
        long minutos = minutosDeConsulta(duracionHoras);

        LocalDate hoy = LocalDate.now(reloj);
        LocalDate ultimoDia = hoy.plusDays(HORIZONTE_DIAS);
        List<String> disponibles = new ArrayList<>();
        List<DiaBloqueado> bloqueados = new ArrayList<>();

        if (paseadorEstaDisponible(paseadorId)) {
            // Dos consultas para todo el mes (franjas y solicitudes) y el resto se calcula en memoria.
            Map<Integer, List<Franja>> franjasPorDiaDeSemana = new HashMap<>();
            for (DisponibilidadPaseador f : disponibilidadRepository.findByPaseadorIdOrderByDiaSemanaAscHoraDesdeAsc(paseadorId)) {
                franjasPorDiaDeSemana
                        .computeIfAbsent((int) f.getDiaSemana(), dia -> new ArrayList<>())
                        .add(new Franja(f.getHoraDesde(), f.getHoraHasta()));
            }
            Set<LocalDate> diasOcupados = diasConSolicitud(
                    paseadorId, mes.atDay(1), mes.plusMonths(1).atDay(1), ESTADOS_QUE_BLOQUEAN_EL_DIA, null);

            LocalDateTime ahora = LocalDateTime.now(reloj);
            for (int numeroDia = 1; numeroDia <= mes.lengthOfMonth(); numeroDia++) {
                LocalDate fecha = mes.atDay(numeroDia);
                if (fecha.isBefore(hoy) || fecha.isAfter(ultimoDia)) {
                    continue;
                }

                Optional<DiaBloqueado> bloqueo = bloqueoDe(fecha, diasOcupados);
                if (bloqueo.isPresent()) {
                    bloqueados.add(bloqueo.get());
                    continue;
                }

                List<Franja> franjas = franjasPorDiaDeSemana.getOrDefault(fecha.getDayOfWeek().getValue(), List.of());
                if (!CalculadoraHorarios.horariosLibres(franjas, fecha, minutos, ahora).isEmpty()) {
                    disponibles.add(fecha.toString());
                }
            }
        }
        return new DiasDisponiblesResponse(hoy.toString(), ultimoDia.toString(), disponibles, bloqueados);
    }

    // ---------- Validaciones que usa SolicitudService ----------

    /**
     * Valida un turno nuevo: que sea futuro y esté dentro de los próximos 60 días, que no sea
     * domingo ni feriado, que el paseador esté disponible y no tenga ya otra solicitud ese día,
     * y que el turno entre completo en una franja de ese día.
     *
     * @param duracionHoras        puede ser null (servicios sin duración): se toma 1 hora
     * @param solicitudIdExcluida  solicitud a ignorar (la propia, al editarla); null si es nueva
     */
    public void validarTurno(Long paseadorId, LocalDateTime inicio, BigDecimal duracionHoras, Long solicitudIdExcluida) {
        if (!inicio.isAfter(LocalDateTime.now(reloj))) {
            throw new ReglaNegocioException("El horario elegido ya pasó");
        }
        LocalDate dia = inicio.toLocalDate();
        if (!dentroDelHorizonte(dia)) {
            throw new ReglaNegocioException("Solo se pueden pedir turnos dentro de los próximos " + HORIZONTE_DIAS + " días");
        }
        if (!paseadorEstaDisponible(paseadorId)) {
            throw new ReglaNegocioException("El paseador no está disponible en este momento");
        }

        Set<LocalDate> diasOcupados = diasConSolicitud(
                paseadorId, dia, dia.plusDays(1), ESTADOS_QUE_BLOQUEAN_EL_DIA, solicitudIdExcluida);
        Optional<DiaBloqueado> bloqueo = bloqueoDe(dia, diasOcupados);
        if (bloqueo.isPresent()) {
            throw new ReglaNegocioException(mensajeDeBloqueo(bloqueo.get()));
        }

        LocalDateTime fin = inicio.plusMinutes(minutosOcupados(duracionHoras));
        boolean mismoDia = fin.toLocalDate().equals(dia);
        if (!mismoDia || !CalculadoraHorarios.cabeEnAlgunaFranja(
                franjasDelDia(paseadorId, dia), inicio.toLocalTime(), fin.toLocalTime())) {
            throw new ReglaNegocioException("El paseador no atiende en ese día y horario");
        }
    }

    /**
     * Se vuelve a controlar al aceptar: dos dueños pueden haber pedido el mismo día en el mismo
     * instante, y el paseador no puede quedar con dos paseos aceptados el mismo día.
     */
    public void validarAceptacion(Long paseadorId, LocalDateTime inicio, Long solicitudId) {
        if (!inicio.isAfter(LocalDateTime.now(reloj))) {
            throw new ReglaNegocioException("El horario de esta solicitud ya pasó");
        }
        LocalDate dia = inicio.toLocalDate();
        if (!diasConSolicitud(paseadorId, dia, dia.plusDays(1), ESTADOS_COMPROMETIDOS, solicitudId).isEmpty()) {
            throw new ReglaNegocioException("Ya tenés un paseo aceptado ese día");
        }
    }

    // ---------- Internos ----------

    /** ¿Se puede reservar ese día? De hoy a hoy + 60 días, ambos incluidos. */
    private boolean dentroDelHorizonte(LocalDate fecha) {
        LocalDate hoy = LocalDate.now(reloj);
        return !fecha.isBefore(hoy) && !fecha.isAfter(hoy.plusDays(HORIZONTE_DIAS));
    }

    /** Si el día está bloqueado devuelve el motivo: domingo, feriado o paseador ocupado. */
    private Optional<DiaBloqueado> bloqueoDe(LocalDate fecha, Set<LocalDate> diasOcupados) {
        if (fecha.getDayOfWeek() == DayOfWeek.SUNDAY) {
            return Optional.of(new DiaBloqueado(fecha.toString(), TipoBloqueo.DOMINGO, "Domingo"));
        }
        Optional<String> feriado = Feriados.nombreDe(fecha);
        if (feriado.isPresent()) {
            return Optional.of(new DiaBloqueado(fecha.toString(), TipoBloqueo.FERIADO, feriado.get()));
        }
        if (diasOcupados.contains(fecha)) {
            return Optional.of(new DiaBloqueado(fecha.toString(), TipoBloqueo.OCUPADO, "Paseador ocupado"));
        }
        return Optional.empty();
    }

    private String mensajeDeBloqueo(DiaBloqueado bloqueo) {
        return switch (bloqueo.tipo()) {
            case DOMINGO -> "No se atiende los domingos";
            case FERIADO -> "No se atiende ese día: " + bloqueo.motivo();
            case OCUPADO -> "El paseador ya tiene una solicitud ese día";
        };
    }

    /** Días (dentro de [desde, hastaExcluido)) en los que el paseador tiene solicitudes en esos estados. */
    private Set<LocalDate> diasConSolicitud(Long paseadorId, LocalDate desde, LocalDate hastaExcluido,
                                            List<EstadoSolicitud> estados, Long solicitudIdExcluida) {
        Set<LocalDate> dias = new HashSet<>();
        for (SolicitudServicio solicitud : solicitudRepository.buscarOcupadas(
                paseadorId, estados, desde.atStartOfDay(), hastaExcluido.atStartOfDay())) {
            if (!solicitud.getId().equals(solicitudIdExcluida)) {
                dias.add(solicitud.getFechaHoraInicio().toLocalDate());
            }
        }
        return dias;
    }

    private List<Franja> franjasDelDia(Long paseadorId, LocalDate fecha) {
        short diaSemana = (short) fecha.getDayOfWeek().getValue();

        List<Franja> franjas = new ArrayList<>();
        for (DisponibilidadPaseador f : disponibilidadRepository.findByPaseadorIdAndDiaSemanaOrderByHoraDesdeAsc(paseadorId, diaSemana)) {
            franjas.add(new Franja(f.getHoraDesde(), f.getHoraHasta()));
        }
        return franjas;
    }

    private void validarSinFranjasSuperpuestas(List<DisponibilidadPaseador> franjas) {
        franjas.sort(Comparator.comparingInt(DisponibilidadPaseador::getDiaSemana)
                .thenComparing(DisponibilidadPaseador::getHoraDesde));

        for (int i = 1; i < franjas.size(); i++) {
            DisponibilidadPaseador anterior = franjas.get(i - 1);
            DisponibilidadPaseador actual = franjas.get(i);

            boolean mismoDia = anterior.getDiaSemana() == actual.getDiaSemana();
            if (mismoDia && actual.getHoraDesde().isBefore(anterior.getHoraHasta())) {
                throw new ReglaNegocioException("Hay franjas superpuestas el " + nombreDia(actual.getDiaSemana()));
            }
        }
    }

    private boolean paseadorEstaDisponible(Long paseadorId) {
        return paseadorPerfilRepository.existsByUsuarioIdAndDisponibleTrue(paseadorId);
    }

    private Usuario buscarPaseador(Long id) {
        return usuarioRepository.findById(id)
                .filter(usuario -> usuario.getRol() == Rol.PASEADOR && usuario.isActivo())
                .orElseThrow(() -> new RecursoNoEncontradoException("No existe un paseador con id " + id));
    }

    private long minutosDeConsulta(BigDecimal duracionHoras) {
        if (duracionHoras.compareTo(BigDecimal.ZERO) <= 0 || duracionHoras.compareTo(DURACION_MAXIMA_HORAS) > 0) {
            throw new ReglaNegocioException("La duración debe ser mayor a 0 y de hasta 2 horas");
        }
        return duracionHoras.multiply(MINUTOS_POR_HORA).longValue();
    }

    private long minutosOcupados(BigDecimal duracionHoras) {
        BigDecimal horas = duracionHoras != null ? duracionHoras : DURACION_POR_DEFECTO_HORAS;
        return horas.multiply(MINUTOS_POR_HORA).longValue();
    }

    private String nombreDia(int diaSemana) {
        return DayOfWeek.of(diaSemana).getDisplayName(TextStyle.FULL, Locale.forLanguageTag("es-AR"));
    }

    private List<FranjaResponse> convertir(List<DisponibilidadPaseador> franjas) {
        List<FranjaResponse> respuesta = new ArrayList<>();
        for (DisponibilidadPaseador franja : franjas) {
            respuesta.add(FranjaResponse.desde(franja));
        }
        return respuesta;
    }
}
