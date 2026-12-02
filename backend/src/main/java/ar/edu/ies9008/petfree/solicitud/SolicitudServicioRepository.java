package ar.edu.ies9008.petfree.solicitud;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;

import java.time.LocalDateTime;
import java.util.Collection;
import java.util.List;

public interface SolicitudServicioRepository extends JpaRepository<SolicitudServicio, Long> {

    List<SolicitudServicio> findAllByOrderByCreatedAtDesc();

    List<SolicitudServicio> findByDuenoIdOrderByCreatedAtDesc(Long duenoId);

    List<SolicitudServicio> findByPaseadorIdOrderByCreatedAtDesc(Long paseadorId);

    // Turnos del paseador en los estados indicados cuyo inicio cae en [desde, hasta).
    // El límite superior es exclusivo para que un turno a las 00:00 del día siguiente no se cuele.
    @Query("SELECT s FROM SolicitudServicio s WHERE s.paseador.id = :paseadorId AND s.estado IN :estados "
            + "AND s.fechaHoraInicio >= :desde AND s.fechaHoraInicio < :hasta")
    List<SolicitudServicio> buscarOcupadas(Long paseadorId, Collection<EstadoSolicitud> estados,
                                           LocalDateTime desde, LocalDateTime hasta);
}
