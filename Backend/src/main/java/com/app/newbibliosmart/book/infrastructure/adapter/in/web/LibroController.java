package com.app.newbibliosmart.book.infrastructure.adapter.in.web;

import com.app.newbibliosmart.book.application.EjemplarService;
import com.app.newbibliosmart.book.application.LibroAutorService;
import com.app.newbibliosmart.book.application.LibroService;
import com.app.newbibliosmart.book.domain.Libro;
import com.app.newbibliosmart.book.infrastructure.adapter.in.web.dto.CrearLibroRequest;
import com.app.newbibliosmart.book.infrastructure.adapter.in.web.dto.LibroResponse;
import jakarta.servlet.http.HttpServletResponse;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/libros")
@RequiredArgsConstructor
public class LibroController {

    private final LibroService libroService;
    private final LibroAutorService libroAutorService;
    private final EjemplarService ejemplarService;

    @PostMapping
    public ResponseEntity<LibroResponse> registrar(
            @Valid @RequestBody CrearLibroRequest request) {

        Libro libro = libroService.registrar(
                request.titulo(),
                request.isbn(),
                request.categoria(),
                request.anioPublicacion(),
                request.editorial()
        );

        return ResponseEntity
                .status(HttpStatus.CREATED)
                .body(convertirAResponse(libro));
    }

    /**
     * Catálogo. `soloDisponibles=true` deja únicamente los libros con al menos
     * una copia DISPONIBLE; el filtro se aplica antes de paginar.
     */
    @GetMapping
    public List<LibroResponse> listar(
            @RequestParam(required = false) Boolean soloDisponibles,
            @RequestParam(required = false) Integer page,
            @RequestParam(required = false) Integer size,
            HttpServletResponse response) {

        List<LibroResponse> todos = libroService.listar()
                .stream()
                .map(this::convertirAResponse)
                .filter(libro -> !Boolean.TRUE.equals(soloDisponibles)
                        || libro.ejemplaresDisponibles() > 0)
                .toList();

        return Paginacion.recortar(todos, page, size, response);
    }

    @GetMapping("/{id}")
    public LibroResponse buscarPorId(@PathVariable Long id) {
        Libro libro = libroService.buscarPorId(id);
        return convertirAResponse(libro);
    }

    @GetMapping("/buscar")
    public List<LibroResponse> buscarCatalogo(
            @RequestParam String texto,
            @RequestParam(required = false) Boolean soloDisponibles,
            @RequestParam(required = false) Integer page,
            @RequestParam(required = false) Integer size,
            HttpServletResponse response) {

        List<LibroResponse> encontrados = libroService.buscarCatalogo(texto)
                .stream()
                .map(this::convertirAResponse)
                .filter(libro -> !Boolean.TRUE.equals(soloDisponibles)
                        || libro.ejemplaresDisponibles() > 0)
                .toList();

        return Paginacion.recortar(encontrados, page, size, response);
    }

    @PutMapping("/{id}")
    public ResponseEntity<LibroResponse> actualizar(
            @PathVariable Long id,
            @Valid @RequestBody CrearLibroRequest request) {

        Libro libroActualizado = libroService.actualizar(
                id,
                request.titulo(),
                request.isbn(),
                request.categoria(),
                request.anioPublicacion(),
                request.editorial(),
                request.version()
        );

        return ResponseEntity.ok(convertirAResponse(libroActualizado));
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> eliminar(@PathVariable Long id) {
        libroService.eliminar(id);
        return ResponseEntity.noContent().build();
    }

    private LibroResponse convertirAResponse(Libro libro) {
        return new LibroResponse(
                libro.getIdLibro(),
                libro.getTitulo(),
                libro.getIsbn(),
                libro.getCategoria(),
                libroAutorService.obtenerAutoresPorLibro(libro.getIdLibro()),
                libro.getAnioPublicacion(),
                libro.getEditorial().getNombre(),
                libro.getFotoFilename(),
                libro.getVersion(),
                ejemplarService.contarEjemplaresDisponibles(libro.getIdLibro())
        );
    }
}
