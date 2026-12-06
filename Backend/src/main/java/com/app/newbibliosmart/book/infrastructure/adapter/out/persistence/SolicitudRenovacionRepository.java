package com.app.newbibliosmart.book.infrastructure.adapter.out.persistence;

import com.app.newbibliosmart.book.domain.SolicitudRenovacion;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface SolicitudRenovacionRepository
        extends JpaRepository<SolicitudRenovacion, Long> {

    List<SolicitudRenovacion> findByLector_IdLectorOrderByFechaSolicitudDescIdSolicitudDesc(Long idLector);

    List<SolicitudRenovacion> findByEstadoOrderByFechaSolicitudDescIdSolicitudDesc(String estado);

    List<SolicitudRenovacion> findAllByOrderByFechaSolicitudDescIdSolicitudDesc();

    boolean existsByPrestamo_IdPrestamoAndEstado(Long idPrestamo, String estado);

    Optional<SolicitudRenovacion> findFirstByPrestamo_IdPrestamoAndEstado(
            Long idPrestamo, String estado);
}
