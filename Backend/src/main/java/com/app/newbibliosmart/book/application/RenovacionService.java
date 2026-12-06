package com.app.newbibliosmart.book.application;

import com.app.newbibliosmart.book.domain.Prestamo;
import com.app.newbibliosmart.book.domain.Renovacion;
import com.app.newbibliosmart.book.infrastructure.adapter.out.persistence.PrestamoRepository;
import com.app.newbibliosmart.book.infrastructure.adapter.out.persistence.RenovacionRepository;
import com.app.newbibliosmart.book.infrastructure.adapter.out.persistence.ReservaRepository;
import com.app.newbibliosmart.book.infrastructure.adapter.out.persistence.SolicitudRenovacionRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.util.List;

@Service @RequiredArgsConstructor
public class RenovacionService {

    private final RenovacionRepository renovacionRepository;
    private final PrestamoRepository prestamoRepository;
    private final ReservaRepository reservaRepository;
    private final SolicitudRenovacionRepository solicitudRenovacionRepository;
    private final AuditoriaService auditoriaService;

    @Value("${bibliosmart.prestamo.plazo-dias}")
    private long plazoPrestamoDias;

    @Value("${bibliosmart.prestamo.maximas-renovaciones:2}")
    private long maximasRenovaciones;

    @Transactional
    public Renovacion renovar(Long idPrestamo) {

        Prestamo prestamo = prestamoRepository.findById(idPrestamo)
                .orElseThrow(() ->
                        new IllegalArgumentException(
                                "Préstamo no encontrado con ID: " + idPrestamo
                        )
                );

        if (!"ACTIVO".equals(prestamo.getEstado())) {
            throw new IllegalArgumentException(
                    "Solo se puede renovar un préstamo activo"
            );
        }

        long renovacionesHechas =
                renovacionRepository.countByPrestamo_IdPrestamo(idPrestamo);

        if (renovacionesHechas >= maximasRenovaciones) {
            throw new IllegalArgumentException(
                    "Este préstamo ya alcanzó el máximo de "
                            + maximasRenovaciones + " renovaciones."
            );
        }

        if (solicitudRenovacionRepository
                .existsByPrestamo_IdPrestamoAndEstado(idPrestamo, "PENDIENTE")) {
            throw new IllegalArgumentException(
                    "Hay una solicitud de renovación pendiente. "
                            + "Apruébala desde Solicitudes de renovación."
            );
        }

        Long idLibro = prestamo
                .getEjemplar()
                .getLibro()
                .getIdLibro();

        Long idLector = prestamo
                .getLector()
                .getIdLector();

        boolean reservadoPorOtroLector =
                reservaRepository
                        .existsByLibro_IdLibroAndEstadoAndLector_IdLectorNot(
                                idLibro,
                                "ACTIVA",
                                idLector
                        );

        if (reservadoPorOtroLector) {
            throw new IllegalArgumentException("No se puede renovar porque el libro está reservado por otro lector");
        }

        LocalDate fechaRenovacion = LocalDate.now();

        LocalDate nuevaFechaVencimiento = prestamo.getFechaVencimiento().plusDays(plazoPrestamoDias);

        Renovacion renovacion = new Renovacion();
        renovacion.setPrestamo(prestamo);
        renovacion.setFechaRenovacion(fechaRenovacion);
        renovacion.setNuevaFechaVencimiento(nuevaFechaVencimiento);
        prestamo.setFechaVencimiento(nuevaFechaVencimiento);
        prestamoRepository.save(prestamo);
        Renovacion guardada = renovacionRepository.save(renovacion);
        auditoriaService.registrar(
                "RENOVACION", guardada.getIdRenovacion(), "CREAR");
        return guardada;
    }

    @Transactional(readOnly = true)
    public List<Renovacion> listarPorPrestamo(Long idPrestamo) {
        return renovacionRepository
                .findByPrestamo_IdPrestamoOrderByIdRenovacionDesc(idPrestamo);
    }
}