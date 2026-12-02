package ar.edu.ies9008.petfree.solicitud;

import ar.edu.ies9008.petfree.calificacion.CalificacionRepository;
import ar.edu.ies9008.petfree.common.exception.AccesoDenegadoException;
import ar.edu.ies9008.petfree.common.exception.RecursoNoEncontradoException;
import ar.edu.ies9008.petfree.common.exception.ReglaNegocioException;
import ar.edu.ies9008.petfree.common.exception.TransicionInvalidaException;
import ar.edu.ies9008.petfree.disponibilidad.DisponibilidadService;
import ar.edu.ies9008.petfree.email.NotificacionService;
import ar.edu.ies9008.petfree.mascota.Mascota;
import ar.edu.ies9008.petfree.mascota.MascotaRepository;
import ar.edu.ies9008.petfree.tiposervicio.TipoServicio;
import ar.edu.ies9008.petfree.tiposervicio.TipoServicioRepository;
import ar.edu.ies9008.petfree.usuario.Rol;
import ar.edu.ies9008.petfree.usuario.Usuario;
import ar.edu.ies9008.petfree.usuario.UsuarioRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.Clock;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;

@Service
@Transactional
public class SolicitudService {

    private static final BigDecimal DURACION_MAXIMA_HORAS = new BigDecimal("2");
    private static final long MINUTOS_ANTES_PARA_INICIAR = 15;

    private final SolicitudServicioRepository solicitudRepository;
    private final UsuarioRepository usuarioRepository;
    private final MascotaRepository mascotaRepository;
    private final TipoServicioRepository tipoServicioRepository;
    private final DisponibilidadService disponibilidadService;
    private final CalificacionRepository calificacionRepository;
    private final Clock reloj;
    private final NotificacionService notificacionService;

    public SolicitudService(SolicitudServicioRepository solicitudRepository, UsuarioRepository usuarioRepository,
                            MascotaRepository mascotaRepository, TipoServicioRepository tipoServicioRepository,
                            DisponibilidadService disponibilidadService, CalificacionRepository calificacionRepository,
                            Clock reloj, NotificacionService notificacionService) {
        this.solicitudRepository = solicitudRepository;
        this.usuarioRepository = usuarioRepository;
        this.mascotaRepository = mascotaRepository;
        this.tipoServicioRepository = tipoServicioRepository;
        this.disponibilidadService = disponibilidadService;
        this.calificacionRepository = calificacionRepository;
        this.reloj = reloj;
        this.notificacionService = notificacionService;
    }

    public List<SolicitudResponse> listar() {
        return convertir(solicitudRepository.findAllByOrderByCreatedAtDesc());
    }

    public List<SolicitudResponse> listarPropias(Long duenoId) {
        return convertir(solicitudRepository.findByDuenoIdOrderByCreatedAtDesc(duenoId));
    }

    public List<SolicitudResponse> listarRecibidas(Long paseadorId) {
        return convertir(solicitudRepository.findByPaseadorIdOrderByCreatedAtDesc(paseadorId));
    }

    public SolicitudResponse buscarPorId(Long id, Long usuarioId) {
        SolicitudServicio solicitud = buscarSolicitud(id);
        if (!esDueno(solicitud, usuarioId) && !esPaseador(solicitud, usuarioId)) {
            throw new AccesoDenegadoException("No tiene permiso para ver esta solicitud");
        }
        return convertirResponse(solicitud);
    }

    public SolicitudResponse crear(CrearSolicitudRequest request, Long duenoId) {
        Mascota mascota = mascotaRepository.findById(request.mascotaId())
                .orElseThrow(() -> new RecursoNoEncontradoException("No existe una mascota con id " + request.mascotaId()));
        if (!mascota.getDueno().getId().equals(duenoId)) {
            throw new AccesoDenegadoException("La mascota no pertenece al usuario autenticado");
        }

        Usuario paseador = usuarioRepository.findById(request.paseadorId())
                .orElseThrow(() -> new RecursoNoEncontradoException("No existe un paseador con id " + request.paseadorId()));
        if (paseador.getRol() != Rol.PASEADOR || !paseador.isActivo()) {
            throw new ReglaNegocioException("El usuario indicado no es un paseador activo");
        }

        TipoServicio tipoServicio = tipoServicioRepository.findById(request.tipoServicioId())
                .orElseThrow(() -> new RecursoNoEncontradoException("No existe un tipo de servicio con id " + request.tipoServicioId()));

        SolicitudServicio solicitud = new SolicitudServicio();
        solicitud.setDueno(mascota.getDueno());
        solicitud.setPaseador(paseador);
        solicitud.setMascota(mascota);
        solicitud.setTipoServicio(tipoServicio);
        solicitud.setEstado(EstadoSolicitud.PENDIENTE_PASEADOR);
        cargarDuracionYDireccion(solicitud, request.duracionHoras(), request.direccion());

        // Se valida con la duración ya cargada: define cuánto tiempo ocupa el turno.
        disponibilidadService.validarTurno(paseador.getId(), request.fechaHoraInicio(), solicitud.getDuracionHoras(), null);
        solicitud.setFechaHoraInicio(request.fechaHoraInicio());

        solicitudRepository.save(solicitud);
        notificacionService.solicitudCreada(solicitud);
        return convertirResponse(solicitud);
    }

    public SolicitudResponse actualizar(Long id, ActualizarSolicitudRequest request, Long duenoId) {
        SolicitudServicio solicitud = buscarSolicitud(id);
        if (!esDueno(solicitud, duenoId)) {
            throw new AccesoDenegadoException("La solicitud no pertenece al usuario autenticado");
        }
        if (solicitud.getEstado() != EstadoSolicitud.PENDIENTE_PASEADOR) {
            throw new ReglaNegocioException("Solo se puede modificar una solicitud pendiente de aceptación");
        }
        cargarDuracionYDireccion(solicitud, request.duracionHoras(), request.direccion());

        // Cambiar la duración cambia la hora de fin: el turno tiene que seguir entrando en la franja
        // y sin pisar otros. (Las solicitudes anteriores al calendario no tienen fecha: no se validan.)
        if (solicitud.getFechaHoraInicio() != null) {
            disponibilidadService.validarTurno(solicitud.getPaseador().getId(), solicitud.getFechaHoraInicio(),
                    solicitud.getDuracionHoras(), solicitud.getId());
        }

        solicitudRepository.save(solicitud);
        return convertirResponse(solicitud);
    }

    public void eliminar(Long id) {
        SolicitudServicio solicitud = buscarSolicitud(id);
        solicitudRepository.delete(solicitud);
    }

    public SolicitudResponse aceptar(Long id, Long paseadorId) {
        SolicitudServicio solicitud = buscarSolicitud(id);
        if (!esPaseador(solicitud, paseadorId)) {
            throw new AccesoDenegadoException("La solicitud no está dirigida al paseador autenticado");
        }
        if (solicitud.getEstado() != EstadoSolicitud.PENDIENTE_PASEADOR) {
            throw new TransicionInvalidaException("No se puede aceptar una solicitud en estado " + solicitud.getEstado());
        }

        // Se valida ANTES de cambiar el estado, y se ignora la propia solicitud, para que no
        // choque consigo misma.
        if (solicitud.getFechaHoraInicio() != null) {
            disponibilidadService.validarAceptacion(paseadorId, solicitud.getFechaHoraInicio(), solicitud.getId());
        }

        solicitud.setEstado(EstadoSolicitud.ACEPTADO_PASEADOR);
        solicitudRepository.save(solicitud);
        notificacionService.solicitudAceptada(solicitud);
        return convertirResponse(solicitud);
    }

    public SolicitudResponse rechazar(Long id, Long paseadorId) {
        SolicitudServicio solicitud = buscarSolicitud(id);
        if (!esPaseador(solicitud, paseadorId)) {
            throw new AccesoDenegadoException("La solicitud no está dirigida al paseador autenticado");
        }
        if (solicitud.getEstado() != EstadoSolicitud.PENDIENTE_PASEADOR) {
            throw new TransicionInvalidaException("No se puede rechazar una solicitud en estado " + solicitud.getEstado());
        }
        solicitud.setEstado(EstadoSolicitud.CANCELADO);
        solicitudRepository.save(solicitud);
        notificacionService.solicitudRechazada(solicitud);
        return convertirResponse(solicitud);
    }

    public SolicitudResponse confirmar(Long id, Long duenoId) {
        SolicitudServicio solicitud = buscarSolicitud(id);
        if (!esDueno(solicitud, duenoId)) {
            throw new AccesoDenegadoException("La solicitud no pertenece al usuario autenticado");
        }
        if (solicitud.getEstado() != EstadoSolicitud.ACEPTADO_PASEADOR) {
            throw new TransicionInvalidaException("No se puede confirmar una solicitud en estado " + solicitud.getEstado());
        }
        solicitud.setEstado(EstadoSolicitud.CONFIRMADO_DUENO);
        solicitudRepository.save(solicitud);
        notificacionService.solicitudConfirmada(solicitud);
        return convertirResponse(solicitud);
    }

    public SolicitudResponse iniciar(Long id, Long paseadorId) {
        SolicitudServicio solicitud = buscarSolicitud(id);
        if (!esPaseador(solicitud, paseadorId)) {
            throw new AccesoDenegadoException("La solicitud no está dirigida al paseador autenticado");
        }
        if (solicitud.getEstado() != EstadoSolicitud.CONFIRMADO_DUENO) {
            throw new TransicionInvalidaException("No se puede iniciar una solicitud en estado " + solicitud.getEstado());
        }

        // El paseo se habilita 15 minutos antes del turno. Las solicitudes anteriores al calendario
        // no tienen fecha: esas se pueden iniciar en cualquier momento.
        LocalDateTime ahora = LocalDateTime.now(reloj);
        if (solicitud.getFechaHoraInicio() != null
                && ahora.isBefore(solicitud.getFechaHoraInicio().minusMinutes(MINUTOS_ANTES_PARA_INICIAR))) {
            throw new ReglaNegocioException("Todavía no podés iniciar el paseo: se habilita 15 minutos antes del turno");
        }

        solicitud.setEstado(EstadoSolicitud.EN_CURSO);
        solicitud.setIniciadoEn(ahora);
        solicitudRepository.save(solicitud);
        return convertirResponse(solicitud);
    }

    public SolicitudResponse finalizar(Long id, Long paseadorId) {
        SolicitudServicio solicitud = buscarSolicitud(id);
        if (!esPaseador(solicitud, paseadorId)) {
            throw new AccesoDenegadoException("La solicitud no está dirigida al paseador autenticado");
        }
        if (solicitud.getEstado() != EstadoSolicitud.EN_CURSO) {
            throw new TransicionInvalidaException("No se puede finalizar una solicitud en estado " + solicitud.getEstado());
        }

        solicitud.setEstado(EstadoSolicitud.FINALIZADO);
        solicitud.setFinalizadoEn(LocalDateTime.now(reloj));
        solicitudRepository.save(solicitud);
        notificacionService.paseoFinalizado(solicitud);
        return convertirResponse(solicitud);
    }

    public SolicitudResponse cancelar(Long id, Long usuarioId) {
        SolicitudServicio solicitud = buscarSolicitud(id);
        boolean esDueno = esDueno(solicitud, usuarioId);
        boolean esPaseador = esPaseador(solicitud, usuarioId);

        if (!esDueno && !esPaseador) {
            throw new AccesoDenegadoException("No tiene permiso para operar sobre esta solicitud");
        }
        if (solicitud.getEstado() == EstadoSolicitud.PENDIENTE_PASEADOR && !esDueno) {
            throw new AccesoDenegadoException("Solo el dueño puede cancelar una solicitud pendiente de aceptación");
        }
        if (solicitud.getEstado() != EstadoSolicitud.PENDIENTE_PASEADOR
                && solicitud.getEstado() != EstadoSolicitud.ACEPTADO_PASEADOR) {
            throw new TransicionInvalidaException("No se puede cancelar una solicitud en estado " + solicitud.getEstado());
        }

        solicitud.setEstado(EstadoSolicitud.CANCELADO);
        solicitudRepository.save(solicitud);
        notificacionService.solicitudCancelada(solicitud, usuarioId);
        return convertirResponse(solicitud);
    }

    private void cargarDuracionYDireccion(SolicitudServicio solicitud, BigDecimal duracionHoras, String direccion) {
        TipoServicio tipoServicio = solicitud.getTipoServicio();

        if (tipoServicio.isRequiereDuracion()) {
            if (duracionHoras == null) {
                throw new ReglaNegocioException("La duración es obligatoria para este tipo de servicio");
            }
            if (duracionHoras.compareTo(DURACION_MAXIMA_HORAS) > 0) {
                throw new ReglaNegocioException("La duración del paseo no puede superar las 2 horas");
            }
            solicitud.setDuracionHoras(duracionHoras);
        }

        if (tipoServicio.isRequiereDireccion()) {
            if (direccion == null || direccion.isBlank()) {
                throw new ReglaNegocioException("La dirección es obligatoria para este tipo de servicio");
            }
            solicitud.setDireccion(direccion);
        }
    }

    private SolicitudServicio buscarSolicitud(Long id) {
        return solicitudRepository.findById(id)
                .orElseThrow(() -> new RecursoNoEncontradoException("No existe una solicitud con id " + id));
    }

    private boolean esDueno(SolicitudServicio solicitud, Long usuarioId) {
        return solicitud.getDueno().getId().equals(usuarioId);
    }

    private boolean esPaseador(SolicitudServicio solicitud, Long usuarioId) {
        return solicitud.getPaseador() != null && solicitud.getPaseador().getId().equals(usuarioId);
    }

    private SolicitudResponse convertirResponse(SolicitudServicio solicitud) {
        boolean calificada = calificacionRepository.existsBySolicitudId(solicitud.getId());
        return SolicitudResponse.desde(solicitud, calificada);
    }

    private List<SolicitudResponse> convertir(List<SolicitudServicio> solicitudes) {
        List<SolicitudResponse> respuesta = new ArrayList<>();
        for (SolicitudServicio solicitud : solicitudes) {
            respuesta.add(convertirResponse(solicitud));
        }
        return respuesta;
    }
}
