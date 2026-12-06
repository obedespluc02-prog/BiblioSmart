package com.app.newbibliosmart.book.application;

import com.app.newbibliosmart.book.domain.Lector;
import com.app.newbibliosmart.book.domain.Prestamo;
import com.app.newbibliosmart.book.domain.SolicitudRenovacion;
import com.app.newbibliosmart.book.infrastructure.adapter.out.persistence.PrestamoRepository;
import com.app.newbibliosmart.book.infrastructure.adapter.out.persistence.RenovacionRepository;
import com.app.newbibliosmart.book.infrastructure.adapter.out.persistence.SolicitudRenovacionRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.time.LocalDate;
import java.util.List;
import java.util.Locale;

/**
 * Guía 16: renovación con aprobación.
 *
 * Flujo:
 *   1. El lector crea una solicitud PENDIENTE para SU préstamo.
 *   2. El personal la aprueba (crea la Renovacion y extiende la fecha) o la rechaza.
 *
 * El tope de renovaciones y la comprobación de reservas siguen viviendo en
 * {@link RenovacionService}; este servicio solo gestiona la solicitud.
 */
@Service
@RequiredArgsConstructor
public class SolicitudRenovacionService {

    private static final List<String> ESTADOS =
            List.of("PENDIENTE", "APROBADA", "RECHAZADA");

    private final SolicitudRenovacionRepository solicitudRepository;
    private final PrestamoRepository prestamoRepository;
    private final RenovacionRepository renovacionRepository;
    private final RenovacionService renovacionService;
    private final SesionService sesionService;
    private final AuditoriaService auditoriaService;

    @Value("${bibliosmart.prestamo.maximas-renovaciones:2}")
    private long maximasRenovaciones;

    /** El lector del token solicita renovar uno de SUS préstamos. */
    @Transactional
    public SolicitudRenovacion solicitarDelActual(Long idPrestamo) {
        Lector lector = sesionService.lectorActual();

        Prestamo prestamo = prestamoRepository.findById(idPrestamo)
                .orElseThrow(() -> new IllegalArgumentException(
                        "Préstamo no encontrado con ID: " + idPrestamo));

        if (!prestamo.getLector().getIdLector().equals(lector.getIdLector())) {
            throw new ResponseStatusException(
                    HttpStatus.FORBIDDEN,
                    "El préstamo no pertenece al lector conectado.");
        }

        if (!"ACTIVO".equals(prestamo.getEstado())) {
            throw new IllegalArgumentException(
                    "Solo se puede solicitar la renovación de un préstamo activo.");
        }

        if (prestamo.getFechaVencimiento().isBefore(LocalDate.now())) {
            throw new IllegalArgumentException(
                    "El préstamo está vencido; devuélvelo y regulariza la situación.");
        }

        long renovacionesHechas =
                renovacionRepository.countByPrestamo_IdPrestamo(idPrestamo);

        if (renovacionesHechas >= maximasRenovaciones) {
            throw new IllegalArgumentException(
                    "Este préstamo ya alcanzó el máximo de "
                            + maximasRenovaciones + " renovaciones.");
        }

        if (solicitudRepository.existsByPrestamo_IdPrestamoAndEstado(
                idPrestamo, "PENDIENTE")) {
            throw new IllegalArgumentException(
                    "Ya hay una solicitud de renovación pendiente para este préstamo.");
        }

        SolicitudRenovacion solicitud = new SolicitudRenovacion(
                prestamo, lector, LocalDate.now(), "PENDIENTE");

        SolicitudRenovacion guardada = solicitudRepository.save(solicitud);
        auditoriaService.registrar(
                "SOLICITUD_RENOVACION", guardada.getIdSolicitud(), "CREAR");

        return guardada;
    }

    @Transactional(readOnly = true)
    public List<SolicitudRenovacion> mias() {
        Lector lector = sesionService.lectorActual();
        return solicitudRepository
                .findByLector_IdLectorOrderByFechaSolicitudDescIdSolicitudDesc(lector.getIdLector());
    }

    @Transactional(readOnly = true)
    public List<SolicitudRenovacion> listar(String estado) {
        if (estado == null || estado.isBlank()) {
            return solicitudRepository.findAllByOrderByFechaSolicitudDescIdSolicitudDesc();
        }

        String normalizado = estado.trim().toUpperCase(Locale.ROOT);
        if (!ESTADOS.contains(normalizado)) {
            throw new IllegalArgumentException("Estado no válido: " + estado);
        }

        return solicitudRepository
                .findByEstadoOrderByFechaSolicitudDescIdSolicitudDesc(normalizado);
    }

    /**
     * El personal aprueba: se marca la solicitud y se delega la renovación real
     * en RenovacionService (que aplica el tope de 2 y las reservas de terceros).
     * Si la renovación falla, la transacción revierte y la solicitud sigue PENDIENTE.
     */
    @Transactional
    public SolicitudRenovacion aprobar(Long idSolicitud) {
        SolicitudRenovacion solicitud = buscarPendiente(idSolicitud);

        // Se marca antes de llamar a renovar para que la comprobación de
        // "solicitud pendiente" de RenovacionService no vea esta misma fila.
        solicitud.setEstado("APROBADA");
        solicitud.setFechaResolucion(LocalDate.now());
        solicitud.setUsuarioResuelve(sesionService.usuarioActual());
        solicitudRepository.save(solicitud);

        renovacionService.renovar(solicitud.getPrestamo().getIdPrestamo());

        auditoriaService.registrar(
                "SOLICITUD_RENOVACION", idSolicitud, "APROBAR");

        return solicitud;
    }

    @Transactional
    public SolicitudRenovacion rechazar(Long idSolicitud, String motivo) {
        SolicitudRenovacion solicitud = buscarPendiente(idSolicitud);

        solicitud.setEstado("RECHAZADA");
        solicitud.setFechaResolucion(LocalDate.now());
        solicitud.setUsuarioResuelve(sesionService.usuarioActual());
        solicitud.setMotivoRechazo(
                motivo == null || motivo.isBlank()
                        ? "Rechazada por el personal."
                        : motivo.trim());
        solicitudRepository.save(solicitud);

        auditoriaService.registrar(
                "SOLICITUD_RENOVACION", idSolicitud, "RECHAZAR");

        return solicitud;
    }

    private SolicitudRenovacion buscarPendiente(Long idSolicitud) {
        SolicitudRenovacion solicitud = solicitudRepository.findById(idSolicitud)
                .orElseThrow(() -> new IllegalArgumentException(
                        "Solicitud de renovación no encontrada con ID: " + idSolicitud));

        if (!"PENDIENTE".equals(solicitud.getEstado())) {
            throw new IllegalArgumentException(
                    "La solicitud ya fue resuelta (" + solicitud.getEstado() + ").");
        }

        return solicitud;
    }
}
