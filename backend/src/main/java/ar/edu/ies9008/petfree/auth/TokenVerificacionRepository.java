package ar.edu.ies9008.petfree.auth;

import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface TokenVerificacionRepository extends JpaRepository<TokenVerificacion, Long> {

    Optional<TokenVerificacion> findByToken(String token);

    // Tokens todavía sin usar de un usuario: se invalidan al pedir un mail nuevo.
    List<TokenVerificacion> findByUsuarioIdAndUsadoFalse(Long usuarioId);

    // El último token generado para un usuario (el que vence más tarde).
    Optional<TokenVerificacion> findFirstByUsuarioIdOrderByExpiraEnDesc(Long usuarioId);
}
