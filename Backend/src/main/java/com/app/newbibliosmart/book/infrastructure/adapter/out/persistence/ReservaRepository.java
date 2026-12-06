package com.app.newbibliosmart.book.infrastructure.adapter.out.persistence;
import com.app.newbibliosmart.book.domain.Reserva;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;
import java.time.LocalDate;
import java.util.Collection;
import java.util.List;
import java.util.Optional;

@Repository
public interface ReservaRepository extends JpaRepository<Reserva, Long> {
    boolean existsByLibro_IdLibroAndEstadoAndLector_IdLectorNot(
            Long idLibro,
            String estado,
            Long idLector
    );
    List<Reserva> findByEstadoAndFechaLimiteRetiroBefore(
            String estado,
            LocalDate fecha
    );
    List<Reserva> findByEstadoInAndFechaLimiteRetiroBefore(
            Collection<String> estados,
            LocalDate fecha
    );
    Optional<Reserva> findFirstByLibro_IdLibroAndLector_IdLectorAndEstado(
            Long idLibro,
            Long idLector,
            String estado
    );
    Optional<Reserva> findFirstByLibro_IdLibroAndLector_IdLectorAndEstadoInOrderByFechaReservaDesc(
            Long idLibro,
            Long idLector,
            Collection<String> estados
    );
    Optional<Reserva> findFirstByLibro_IdLibroAndEstadoAndFechaLimiteRetiroGreaterThanEqualOrderByFechaReservaAsc(
            Long idLibro,
            String estado,
            LocalDate fecha
    );
    long countByEstado(String estado);
    long countByEstadoIn(Collection<String> estados);
    long countByLector_IdLectorAndEstadoIn(
            Long idLector,
            Collection<String> estados
    );

    List<Reserva> findByLector_IdLector(Long idLector);

    boolean existsByLector_IdLector(Long idLector);
}
