package com.app.newbibliosmart.book.infrastructure.adapter.in.web;

import com.app.newbibliosmart.book.application.LectorService;
import com.app.newbibliosmart.book.domain.Lector;
import com.app.newbibliosmart.book.domain.Usuario;
import com.app.newbibliosmart.book.infrastructure.adapter.in.web.dto.ActualizarContactoRequest;
import com.app.newbibliosmart.book.infrastructure.adapter.in.web.dto.ActualizarLectorRequest;
import com.app.newbibliosmart.book.infrastructure.adapter.in.web.dto.CrearLectorRequest;
import com.app.newbibliosmart.book.infrastructure.adapter.in.web.dto.LectorResponse;
import jakarta.servlet.http.HttpServletResponse;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/lectores")
@RequiredArgsConstructor
public class LectorController {

    private final LectorService lectorService;

    @PostMapping
    public ResponseEntity<LectorResponse> registrar(
            @Valid @RequestBody CrearLectorRequest request) {

        Lector lector = lectorService.registrar(
                request.getIdUsuario(),
                request.getNroLector(),
                request.getDatosContacto()
        );

        return ResponseEntity
                .status(HttpStatus.CREATED)
                .body(convertirAResponse(lector));
    }

    @GetMapping
    public List<LectorResponse> listar(
            @RequestParam(required = false) Integer page,
            @RequestParam(required = false) Integer size,
            HttpServletResponse response) {

        List<LectorResponse> todos = lectorService.listar()
                .stream()
                .map(this::convertirAResponse)
                .toList();

        return Paginacion.recortar(todos, page, size, response);
    }

    @GetMapping("/{id}")
    public LectorResponse buscarPorId(@PathVariable Long id) {
        return convertirAResponse(lectorService.buscarPorId(id));
    }

    /** Bloque 13: el lector del token consulta SU ficha (sin enviar su id). */
    @GetMapping("/mio")
    public LectorResponse mio() {
        return convertirAResponse(lectorService.mio());
    }

    /** Bloque 13: el lector del token cambia SU contacto. */
    @PutMapping("/mio")
    public LectorResponse actualizarMio(
            @Valid @RequestBody ActualizarContactoRequest request) {
        return convertirAResponse(
                lectorService.actualizarContactoPropio(request.getDatosContacto()));
    }

    @PutMapping("/{id}")
    public LectorResponse actualizar(
            @PathVariable Long id,
            @Valid @RequestBody ActualizarLectorRequest request) {

        return convertirAResponse(
                lectorService.actualizar(id, request.getNroLector(), request.getDatosContacto()));
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> eliminar(@PathVariable Long id) {
        lectorService.eliminar(id);
        return ResponseEntity.noContent().build();
    }

    private LectorResponse convertirAResponse(Lector lector) {
        Usuario usuario = lector.getUsuario();
        return new LectorResponse(
                lector.getIdLector(),
                usuario == null ? null : usuario.getIdUsuario(),
                usuario == null ? null : usuario.getUsername(),
                usuario == null ? null : usuario.getNombreCompleto(),
                lector.getNroLector(),
                lector.getDatosContacto(),
                lector.getFechaRegistro()
        );
    }
}
