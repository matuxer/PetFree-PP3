package ar.edu.ies9008.petfree.tiposervicio;

import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface TipoServicioRepository extends JpaRepository<TipoServicio, Long> {

    List<TipoServicio> findAllByOrderByIdAsc();

    boolean existsByCodigo(String codigo);
}
