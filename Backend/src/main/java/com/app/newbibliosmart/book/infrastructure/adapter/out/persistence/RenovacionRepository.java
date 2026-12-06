package com.app.newbibliosmart.book.infrastructure.adapter.out.persistence;

import com.app.newbibliosmart.book.domain.Renovacion;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface RenovacionRepository extends JpaRepository<Renovacion, Long> {
    /** Más reciente primero: el personal ve arriba la última renovación. */
    List<Renovacion> findByPrestamo_IdPrestamoOrderByIdRenovacionDesc(Long idPrestamo);

    long countByPrestamo_IdPrestamo(Long idPrestamo);
}