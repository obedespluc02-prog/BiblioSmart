package com.app.newbibliosmart.book.infrastructure.adapter.out.persistence;

import com.app.newbibliosmart.book.domain.Usuario;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface UsuarioRepository extends JpaRepository<Usuario, Long> {
    List<Usuario> findByRol_IdRol(Long idRol);

    // Guía 11: búsqueda del usuario que inicia sesión.
    Optional<Usuario> findByUsername(String username);

    boolean existsByUsername(String username);

    boolean existsByRol_IdRol(Long idRol);
}