package ar.edu.ies9008.petfree.departamento;

import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface DepartamentoRepository extends JpaRepository<Departamento, Long> {

    List<Departamento> findAllByOrderByNombreAsc();

    boolean existsByNombreIgnoreCase(String nombre);
}
