package com.app.newbibliosmart.book.infrastructure.adapter.out.persistence;

import com.app.newbibliosmart.book.domain.Prestamo;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.time.LocalDate;
import java.util.Optional;

@Repository
public interface PrestamoRepository extends JpaRepository<Prestamo, Long> {
    List<Prestamo> findByLector_IdLector(Long idLector);
    List<Prestamo> findByEjemplar_IdEjemplar(Long idEjemplar);
    List<Prestamo> findByEstado(String estado);
    boolean existsByEjemplar_IdEjemplarAndEstado(Long idEjemplar, String estado);
    /** Préstamo activo de un lector sobre un libro concreto, para explicar el bloqueo. */
    Optional<Prestamo> findFirstByLector_IdLectorAndEjemplar_Libro_IdLibroAndEstadoOrderByFechaPrestamoDesc(
            Long idLector,
            Long idLibro,
            String estado);
    long countByLector_IdLectorAndEstado(Long idLector, String estado);
    List<Prestamo> findByEstadoAndFechaVencimientoBefore(
            String estado,
            LocalDate fecha
    );
    long countByEstado(String estado);

    long countByEstadoAndFechaVencimientoBefore(
            String estado,
            LocalDate fecha
    );

    boolean existsByLector_IdLector(Long idLector);
}
