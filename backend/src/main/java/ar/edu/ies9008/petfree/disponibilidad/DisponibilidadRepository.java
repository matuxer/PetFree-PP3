package ar.edu.ies9008.petfree.disponibilidad;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;

import java.util.List;

public interface DisponibilidadRepository extends JpaRepository<DisponibilidadPaseador, Long> {

    List<DisponibilidadPaseador> findByPaseadorIdOrderByDiaSemanaAscHoraDesdeAsc(Long paseadorId);

    List<DisponibilidadPaseador> findByPaseadorIdAndDiaSemanaOrderByHoraDesdeAsc(Long paseadorId, short diaSemana);

    // Se ejecuta en el momento (no queda esperando al final de la transacción), así el borrado
    // siempre ocurre antes de insertar las franjas nuevas.
    @Modifying(flushAutomatically = true, clearAutomatically = true)
    @Query("DELETE FROM DisponibilidadPaseador d WHERE d.paseador.id = :paseadorId")
    void eliminarPorPaseador(Long paseadorId);
}
