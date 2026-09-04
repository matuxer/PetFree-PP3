package ar.edu.ies9008.petfree.mascota;

import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface MascotaRepository extends JpaRepository<Mascota, Long> {

    List<Mascota> findByDuenoIdOrderByNombreAsc(Long duenoId);
}
