
package ar.edu.ies9008.petfree.calificacion;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;

public interface CalificacionRepository extends JpaRepository<Calificacion, Long> {

    // Comprueba si una solicitud ya fue calificada
    boolean existsBySolicitudId(Long solicitudId);

    // Calcula el promedio de calificaciones de un paseador
    @Query("""
        SELECT AVG(c.puntaje)
        FROM Calificacion c
        WHERE c.paseador.id = :paseadorId
    """)
    Double calcularPromedioPorPaseador(@Param("paseadorId") Long paseadorId);

    // Cuenta cuántas calificaciones recibió un paseador
    long countByPaseadorId(Long paseadorId);

    // Obtiene las calificaciones de un paseador, ordenadas de más recientes a más antiguas
    List<Calificacion> findByPaseadorIdOrderByCreatedAtDesc(Long paseadorId);
}
