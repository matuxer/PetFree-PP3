package ar.edu.ies9008.petfree.usuario;

import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface UsuarioRepository extends JpaRepository<Usuario, Long> {

    List<Usuario> findAllByOrderByApellidoAscNombreAsc();

    boolean existsByEmail(String email);

    Optional<Usuario> findByEmail(String email);
}
