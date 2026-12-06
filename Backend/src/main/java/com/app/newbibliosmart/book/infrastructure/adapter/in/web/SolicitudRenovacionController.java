package com.app.newbibliosmart.book.infrastructure.adapter.in.web;

import com.app.newbibliosmart.book.application.SolicitudRenovacionService;
import com.app.newbibliosmart.book.domain.Lector;
import com.app.newbibliosmart.book.domain.Prestamo;
import com.app.newbibliosmart.book.domain.SolicitudRenovacion;
import com.app.newbibliosmart.book.infrastructure.adapter.in.web.dto.CrearSolicitudRenovacionRequest;
import com.app.newbibliosmart.book.infrastructure.adapter.in.web.dto.RechazarSolicitudRenovacionRequest;
import com.app.newbibliosmart.book.infrastructure.adapter.in.web.dto.SolicitudRenovacionResponse;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

/**
 * Guía 16: solicitudes de renovación.
 *
 *   POST /api/solicitudes-renovacion/mias          -> 201 (lector del token)
 *   GET  /api/solicitudes-renovacion/mias          -> solicitudes propias
 *   GET  /api/solicitudes-renovacion?estado=...    -> lista (personal)
 *   POST /api/solicitudes-renovacion/{id}/aprobar  -> 200 (personal)
 *   POST /api/solicitudes-renovacion/{id}/rechazar -> 200 (personal)
 */
@RestController
@RequestMapping("/api/solicitudes-renovacion")
@RequiredArgsConstructor
public class SolicitudRenovacionController {

    private final SolicitudRenovacionService solicitudService;

    @PostMapping("/mias")
    public ResponseEntity<SolicitudRenovacionResponse> solicitar(
            @Valid @RequestBody CrearSolicitudRenovacionRequest request) {
        SolicitudRenovacion solicitud =
                solicitudService.solicitarDelActual(request.getIdPrestamo());
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(convertirAResponse(solicitud));
    }

    @GetMapping("/mias")
    public List<SolicitudRenovacionResponse> mias() {
        return solicitudService.mias().stream()
                .map(this::convertirAResponse)
                .toList();
    }

    @GetMapping
    public List<SolicitudRenovacionResponse> listar(
            @RequestParam(required = false) String estado) {
        return solicitudService.listar(estado).stream()
                .map(this::convertirAResponse)
                .toList();
    }

    @PostMapping("/{id}/aprobar")
    public SolicitudRenovacionResponse aprobar(@PathVariable Long id) {
        return convertirAResponse(solicitudService.aprobar(id));
    }

    @PostMapping("/{id}/rechazar")
    public SolicitudRenovacionResponse rechazar(
            @PathVariable Long id,
            @Valid @RequestBody(required = false) RechazarSolicitudRenovacionRequest request) {
        String motivo = request == null ? null : request.getMotivo();
        return convertirAResponse(solicitudService.rechazar(id, motivo));
    }

    private SolicitudRenovacionResponse convertirAResponse(
            SolicitudRenovacion solicitud) {

        Prestamo prestamo = solicitud.getPrestamo();
        Lector lector = solicitud.getLector();

        String nombreLector = lector.getUsuario() == null
                ? null
                : lector.getUsuario().getNombreCompleto();

        String resueltoPor = solicitud.getUsuarioResuelve() == null
                ? null
                : solicitud.getUsuarioResuelve().getUsername();

        return new SolicitudRenovacionResponse(
                solicitud.getIdSolicitud(),
                prestamo.getIdPrestamo(),
                prestamo.getEjemplar().getLibro().getTitulo(),
                prestamo.getEjemplar().getCodigo(),
                lector.getNroLector(),
                nombreLector,
                solicitud.getFechaSolicitud(),
                solicitud.getEstado(),
                solicitud.getFechaResolucion(),
                solicitud.getMotivoRechazo(),
                prestamo.getFechaVencimiento(),
                resueltoPor
        );
    }
}
