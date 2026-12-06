package com.app.newbibliosmart.book.infrastructure.adapter.in.web;

import com.app.newbibliosmart.book.application.SancionService;
import com.app.newbibliosmart.book.application.SesionService;
import com.app.newbibliosmart.book.domain.Sancion;
import com.app.newbibliosmart.book.infrastructure.adapter.in.web.dto.CrearSancionRequest;
import com.app.newbibliosmart.book.infrastructure.adapter.in.web.dto.SancionResponse;
import jakarta.servlet.http.HttpServletResponse;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/sanciones")
@RequiredArgsConstructor
public class SancionController {

    private final SancionService sancionService;
    private final SesionService sesionService;

    @PostMapping
    public ResponseEntity<SancionResponse> registrar(
            @Valid @RequestBody CrearSancionRequest request) {
        Sancion sancion = sancionService.registrar(
                request.getIdLector(),
                request.getFechaFinal(),
                request.getMotivo(),
                request.getMonto()
        );
        return ResponseEntity
                .status(HttpStatus.CREATED)
                .body(convertirAResponse(sancion));
    }

    @GetMapping
    public List<SancionResponse> listar(
            @RequestParam(required = false) Long idLector,
            @RequestParam(required = false) Integer page,
            @RequestParam(required = false) Integer size,
            HttpServletResponse response) {

        List<SancionResponse> todos = sancionService.listar(idLector)
                .stream()
                .map(this::convertirAResponse)
                .toList();

        return Paginacion.recortar(todos, page, size, response);
    }

    /** Sanciones del usuario conectado (requiere ficha de lector). */
    @GetMapping("/mias")
    public List<SancionResponse> listarMias(
            @RequestParam(required = false) Integer page,
            @RequestParam(required = false) Integer size,
            HttpServletResponse response) {
        Long idLector = sesionService.lectorActual().getIdLector();
        List<SancionResponse> todos = sancionService.listarPorLector(idLector)
                .stream()
                .map(this::convertirAResponse)
                .toList();
        return Paginacion.recortar(todos, page, size, response);
    }

    @GetMapping("/{id}")
    public SancionResponse buscarPorId(@PathVariable Long id) {
        return convertirAResponse(sancionService.buscarPorId(id));
    }

    @GetMapping("/lector/{idLector}")
    public List<SancionResponse> listarPorLector(
            @PathVariable Long idLector,
            @RequestParam(required = false) Integer page,
            @RequestParam(required = false) Integer size,
            HttpServletResponse response) {
        List<SancionResponse> todos = sancionService.listarPorLector(idLector)
                .stream()
                .map(this::convertirAResponse)
                .toList();
        return Paginacion.recortar(todos, page, size, response);
    }

    /** Marca la sanción como cumplida para desbloquear préstamos. */
    @PatchMapping("/{id}/finalizar")
    public SancionResponse finalizar(@PathVariable Long id) {
        return convertirAResponse(sancionService.finalizar(id));
    }

    private SancionResponse convertirAResponse(Sancion sancion) {
        return new SancionResponse(
                sancion.getIdSancion(),
                sancion.getLector().getIdLector(),
                sancion.getLector().getNroLector(),
                sancion.getFechaInicio(),
                sancion.getFechaFinal(),
                sancion.getMotivo(),
                sancion.getEstado(),
                sancion.getMonto()
        );
    }
}
