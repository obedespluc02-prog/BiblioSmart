package com.app.newbibliosmart.book.infrastructure.adapter.out.persistence;

import com.app.newbibliosmart.book.domain.Rol;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.Optional;

@Repository
public interface RolRepository extends JpaRepository<Rol, Long> {
    Optional<Rol> findByNombreRol(String nombreRol);

    /** Unicidad del nombre (bloque 17): la comparación no distingue mayúsculas. */
    boolean existsByNombreRolIgnoreCase(String nombreRol);

    /** Igual, pero excluyendo el propio rol al editar (puede quedarse con su nombre). */
    boolean existsByNombreRolIgnoreCaseAndIdRolNot(String nombreRol, Long idRol);
}