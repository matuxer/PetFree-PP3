
package ar.edu.ies9008.petfree.calificacion;

import ar.edu.ies9008.petfree.common.exception.AccesoDenegadoException;
import ar.edu.ies9008.petfree.common.exception.RecursoNoEncontradoException;
import ar.edu.ies9008.petfree.common.exception.ReglaNegocioException;
import ar.edu.ies9008.petfree.common.exception.TransicionInvalidaException;
import ar.edu.ies9008.petfree.solicitud.EstadoSolicitud;
import ar.edu.ies9008.petfree.solicitud.SolicitudServicio;
import ar.edu.ies9008.petfree.solicitud.SolicitudServicioRepository;

import java.util.List;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class CalificacionService {

    private final CalificacionRepository calificacionRepository;
    private final SolicitudServicioRepository solicitudRepository;

    public CalificacionService(
            CalificacionRepository calificacionRepository,
            SolicitudServicioRepository solicitudRepository) {
        this.calificacionRepository = calificacionRepository;
        this.solicitudRepository = solicitudRepository;
    }

    @Transactional
    public CalificacionResponse crear(
            Long solicitudId,
            Long duenoId,
            CrearCalificacionRequest request) {

        if (duenoId == null) {
            throw new AccesoDenegadoException("Usuario no autenticado");
        }

        if (request == null || request.puntaje() == null) {
            throw new ReglaNegocioException("El puntaje es obligatorio");
        }

        if (request.puntaje() < 1 || request.puntaje() > 5) {
            throw new ReglaNegocioException(
                    "El puntaje debe estar entre 1 y 5"
            );
        }

        SolicitudServicio solicitud = solicitudRepository.findById(solicitudId)
                .orElseThrow(() -> new RecursoNoEncontradoException(
                        "No existe una solicitud con id " + solicitudId
                ));

        if (!solicitud.getDueno().getId().equals(duenoId)) {
            throw new AccesoDenegadoException(
                    "No tenés permiso para calificar esta solicitud"
            );
        }

        if (solicitud.getEstado() != EstadoSolicitud.FINALIZADO) {
            throw new TransicionInvalidaException(
                    "Solo se pueden calificar solicitudes finalizadas"
            );
        }

        if (calificacionRepository.existsBySolicitudId(solicitudId)) {
            throw new ReglaNegocioException(
                    "Esta solicitud ya tiene una calificación"
            );
        }

        if (solicitud.getPaseador() == null) {
            throw new ReglaNegocioException(
                    "La solicitud no tiene un paseador asignado"
            );
        }

        Calificacion calificacion = new Calificacion();

        calificacion.setSolicitud(solicitud);
        calificacion.setDueno(solicitud.getDueno());
        calificacion.setPaseador(solicitud.getPaseador());
        calificacion.setPuntaje(request.puntaje());
        calificacion.setComentario(request.comentario());

        Calificacion guardada = calificacionRepository.save(calificacion);

        return CalificacionResponse.desde(guardada);
    }

    @Transactional(readOnly = true)
    public CalificacionesPaseadorResponse listarPorPaseador(Long paseadorId) {

        List<Calificacion> calificaciones =
                calificacionRepository.findByPaseadorIdOrderByCreatedAtDesc(paseadorId);

        Double promedio =
                calificacionRepository.calcularPromedioPorPaseador(paseadorId);

        Long cantidad = calificacionRepository.countByPaseadorId(paseadorId);

        List<CalificacionResponse> respuestas = calificaciones.stream()
                .map(CalificacionResponse::desde)
                .toList();

        return new CalificacionesPaseadorResponse(
                paseadorId,
                promedio != null ? promedio : 0.0,
                cantidad,
                respuestas
        );
    }
}
