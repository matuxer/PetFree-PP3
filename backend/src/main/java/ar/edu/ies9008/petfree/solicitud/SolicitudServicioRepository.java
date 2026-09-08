package ar.edu.ies9008.petfree.solicitud;

import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface SolicitudServicioRepository extends JpaRepository<SolicitudServicio, Long> {

    List<SolicitudServicio> findAllByOrderByCreatedAtDesc();

    List<SolicitudServicio> findByDuenoIdOrderByCreatedAtDesc(Long duenoId);

    List<SolicitudServicio> findByPaseadorIdOrderByCreatedAtDesc(Long paseadorId);
}
