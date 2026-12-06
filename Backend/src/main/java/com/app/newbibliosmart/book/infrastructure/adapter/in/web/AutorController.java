package com.app.newbibliosmart.book.infrastructure.adapter.in.web;

import com.app.newbibliosmart.book.application.AutorService;
import com.app.newbibliosmart.book.domain.Autor;
import com.app.newbibliosmart.book.infrastructure.adapter.in.web.dto.AutorResponse;
import com.app.newbibliosmart.book.infrastructure.adapter.in.web.dto.CrearAutorRequest;
import jakarta.servlet.http.HttpServletResponse;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/autores")
@RequiredArgsConstructor
public class AutorController {

    private final AutorService autorService;

    @PostMapping
    public ResponseEntity<AutorResponse> registrar(
            @Valid @RequestBody CrearAutorRequest request) {

        Autor autor = autorService.registrar(request.getNombre());

        return ResponseEntity
                .status(HttpStatus.CREATED)
                .body(convertirAResponse(autor));
    }

    @GetMapping
    public List<AutorResponse> listar(
            @RequestParam(required = false) Integer page,
            @RequestParam(required = false) Integer size,
            HttpServletResponse response) {

        List<AutorResponse> todos = autorService.listar()
                .stream()
                .map(this::convertirAResponse)
                .toList();

        return Paginacion.recortar(todos, page, size, response);
    }

    @GetMapping("/{id}")
    public AutorResponse buscarPorId(@PathVariable Long id) {
        return convertirAResponse(autorService.buscarPorId(id));
    }

    @PutMapping("/{id}")
    public AutorResponse actualizar(
            @PathVariable Long id,
            @Valid @RequestBody CrearAutorRequest request) {

        return convertirAResponse(autorService.actualizar(id, request.getNombre()));
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> eliminar(@PathVariable Long id) {
        autorService.eliminar(id);
        return ResponseEntity.noContent().build();
    }

    private AutorResponse convertirAResponse(Autor autor) {
        return new AutorResponse(autor.getIdAutor(), autor.getNombre());
    }
}
