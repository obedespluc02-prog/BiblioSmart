package com.app.newbibliosmart.book.infrastructure.adapter.in.web;

import com.app.newbibliosmart.book.application.ReservaService;
import com.app.newbibliosmart.book.domain.Reserva;
import com.app.newbibliosmart.book.infrastructure.adapter.in.web.dto.CrearReservaPropiaRequest;
import com.app.newbibliosmart.book.infrastructure.adapter.in.web.dto.CrearReservaRequest;
import com.app.newbibliosmart.book.infrastructure.adapter.in.web.dto.ReservaResponse;
import jakarta.servlet.http.HttpServletResponse;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/reservas")
@RequiredArgsConstructor
public class ReservaController {

    private final ReservaService reservaService;

    /** Lista del personal con filtros opcionales por estado y lector. */
    @GetMapping
    public List<ReservaResponse> listar(
            @RequestParam(required = false) String estado,
            @RequestParam(required = false) Long idLector,
            @RequestParam(required = false) Integer page,
            @RequestParam(required = false) Integer size,
            HttpServletResponse response) {

        List<ReservaResponse> todos = reservaService.listar(estado, idLector).stream()
                .map(this::convertirAResponse)
                .toList();

        return Paginacion.recortar(todos, page, size, response);
    }

    @PostMapping
    public ResponseEntity<ReservaResponse> registrar(@Valid @RequestBody CrearReservaRequest request) {
        Reserva reserva = reservaService.registrar(request.getIdLector(), request.getIdLibro());
        return ResponseEntity.status(HttpStatus.CREATED).body(convertirAResponse(reserva));
    }

    /** El lector conectado reserva un libro sin enviar su id. */
    @PostMapping("/mias")
    public ResponseEntity<ReservaResponse> registrarMia(
            @Valid @RequestBody CrearReservaPropiaRequest request) {
        Reserva reserva = reservaService.registrarParaActual(request.idLibro());
        return ResponseEntity.status(HttpStatus.CREATED).body(convertirAResponse(reserva));
    }

    /** El lector conectado cancela SU reserva. */
    @DeleteMapping("/mias/{id}")
    public ReservaResponse cancelarMia(@PathVariable Long id) {
        return convertirAResponse(reservaService.cancelarDelActual(id));
    }

    @GetMapping("/mias")
    public List<ReservaResponse> listarMias(
            @RequestParam(required = false) Integer page,
            @RequestParam(required = false) Integer size,
            HttpServletResponse response) {
        List<ReservaResponse> todos = reservaService.listarDelActual().stream()
                .map(this::convertirAResponse)
                .toList();
        return Paginacion.recortar(todos, page, size, response);
    }

    /** Reservas de un lector concreto (ficha del lector en la app). */
    @GetMapping("/lector/{idLector}")
    public List<ReservaResponse> listarPorLector(
            @PathVariable Long idLector,
            @RequestParam(required = false) Integer page,
            @RequestParam(required = false) Integer size,
            HttpServletResponse response) {
        List<ReservaResponse> todos = reservaService.listarPorLector(idLector).stream()
                .map(this::convertirAResponse)
                .toList();
        return Paginacion.recortar(todos, page, size, response);
    }

    @PostMapping("/liberar-vencidas")
    public List<ReservaResponse> liberarReservasVencidas() {
        return reservaService.liberarReservasVencidas().stream()
                .map(this::convertirAResponse)
                .toList();
    }

    @DeleteMapping("/{id}")
    public ReservaResponse cancelar(@PathVariable Long id) {
        return convertirAResponse(reservaService.cancelar(id));
    }

    private ReservaResponse convertirAResponse(Reserva reserva) {
        return new ReservaResponse(
                reserva.getIdReserva(),
                reserva.getLector().getIdLector(),
                reserva.getLibro().getIdLibro(),
                reserva.getLibro().getTitulo(),
                reserva.getLector().getNroLector(),
                reserva.getFechaReserva(),
                reserva.getFechaLimiteRetiro(),
                reserva.getEstado()
        );
    }
}
