package com.app.newbibliosmart.book.infrastructure.adapter.out.persistence;

import com.app.newbibliosmart.book.domain.Lector;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.Optional;

@Repository
public interface LectorRepository extends JpaRepository<Lector, Long> {

    /** Permite resolver el lector conectado desde el username del token. */
    Optional<Lector> findByUsuario_Username(String username);

    Optional<Lector> findByUsuario_IdUsuario(Long idUsuario);

    boolean existsByNroLector(String nroLector);
}
