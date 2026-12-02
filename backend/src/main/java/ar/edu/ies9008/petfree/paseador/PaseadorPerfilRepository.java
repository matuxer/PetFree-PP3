package ar.edu.ies9008.petfree.paseador;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;

import java.util.List;

public interface PaseadorPerfilRepository extends JpaRepository<PaseadorPerfil, Long> {

    @Query("SELECT p FROM PaseadorPerfil p WHERE p.disponible = true AND p.usuario.activo = true "
            + "ORDER BY p.experienciaAnios DESC")
    List<PaseadorPerfil> buscarDisponibles();

    @Query("SELECT p FROM PaseadorPerfil p WHERE p.disponible = true AND p.usuario.activo = true "
            + "AND p.departamentoOperativo.id = :departamentoId ORDER BY p.experienciaAnios DESC")
    List<PaseadorPerfil> buscarDisponiblesPorDepartamento(Long departamentoId);

    boolean existsByUsuarioId(Long usuarioId);

    boolean existsByUsuarioIdAndDisponibleTrue(Long usuarioId);
}
