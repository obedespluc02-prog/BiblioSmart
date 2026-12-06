package com.app.newbibliosmart.book.infrastructure.adapter.in.web;

import com.app.newbibliosmart.book.infrastructure.adapter.out.persistence.LibroRepository;
import com.app.newbibliosmart.book.domain.Libro;
import com.app.newbibliosmart.book.infrastructure.adapter.in.web.dto.CambiarEstadoRequest;
import com.app.newbibliosmart.book.infrastructure.adapter.in.web.dto.DisponibilidadLibroResponse;
import com.app.newbibliosmart.book.application.EjemplarService;
import com.app.newbibliosmart.book.domain.Ejemplar;
import com.app.newbibliosmart.book.infrastructure.adapter.in.web.dto.ActualizarEjemplarRequest;
import com.app.newbibliosmart.book.infrastructure.adapter.in.web.dto.CrearEjemplarRequest;
import com.app.newbibliosmart.book.infrastructure.adapter.in.web.dto.EjemplarResponse;
import jakarta.servlet.http.HttpServletResponse;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/ejemplares")
@RequiredArgsConstructor
public class EjemplarController {

    private final EjemplarService ejemplarService;
    private final LibroRepository libroRepository;

    @PostMapping
    public ResponseEntity<EjemplarResponse> registrar(
            @Valid @RequestBody CrearEjemplarRequest request) {

        Ejemplar ejemplar = ejemplarService.registrar(
                request.getCodigo(),
                request.getIdLibro()
        );

        return ResponseEntity
                .status(HttpStatus.CREATED)
                .body(convertirAResponse(ejemplar));
    }

    /**
     * Lista del personal. Filtros opcionales:
     *   estado  = DISPONIBLE | PRESTADO | RESERVADO | REPARACION | PERDIDO | BAJA
     *   idLibro = solo las copias de ese título
     *   texto   = código de ejemplar o título del libro
     * El filtro se aplica antes de paginar.
     */
    @GetMapping
    public List<EjemplarResponse> listar(
            @RequestParam(required = false) String estado,
            @RequestParam(required = false) Long idLibro,
            @RequestParam(required = false) String texto,
            @RequestParam(required = false) Integer page,
            @RequestParam(required = false) Integer size,
            HttpServletResponse response) {

        String estadoNormalizado = (estado == null)
                ? null
                : estado.trim().toUpperCase(java.util.Locale.ROOT);
        String buscado = normalizar(texto);

        List<EjemplarResponse> todos = ejemplarService.listar()
                .stream()
                .map(this::convertirAResponse)
                .filter(ejemplar -> estadoNormalizado == null
                        || estadoNormalizado.isBlank()
                        || estadoNormalizado.equals(ejemplar.getEstado()))
                .filter(ejemplar -> idLibro == null
                        || idLibro.equals(ejemplar.getIdLibro()))
                .filter(ejemplar -> buscado.isEmpty()
                        || normalizar(ejemplar.getCodigo()).contains(buscado)
                        || normalizar(ejemplar.getTituloLibro()).contains(buscado))
                .toList();

        return Paginacion.recortar(todos, page, size, response);
    }

    @GetMapping("/{id}")
    public EjemplarResponse buscarPorId(@PathVariable Long id) {
        return convertirAResponse(ejemplarService.buscarPorId(id));
    }

    @GetMapping("/libro/{idLibro}")
    public List<EjemplarResponse> listarPorLibro(@PathVariable Long idLibro) {
        return ejemplarService.listarPorLibro(idLibro)
                .stream()
                .map(this::convertirAResponse)
                .toList();
    }

    @PutMapping("/{id}")
    public EjemplarResponse actualizar(
            @PathVariable Long id,
            @Valid @RequestBody ActualizarEjemplarRequest request) {

        return convertirAResponse(ejemplarService.actualizar(id, request.getCodigo()));
    }

    @PatchMapping("/{id}/estado")
    public EjemplarResponse cambiarEstado(
            @PathVariable Long id,
            @Valid @RequestBody CambiarEstadoRequest request) {

        return convertirAResponse(ejemplarService.cambiarEstado(id, request.getEstado()));
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> eliminar(@PathVariable Long id) {
        ejemplarService.eliminar(id);
        return ResponseEntity.noContent().build();
    }

    @GetMapping("/disponibilidad/libro/{idLibro}")
    public DisponibilidadLibroResponse consultarDisponibilidad(
            @PathVariable Long idLibro) {

        Libro libro = libroRepository.findById(idLibro)
                .orElseThrow(() ->
                        new IllegalArgumentException(
                                "Libro no encontrado con ID: " + idLibro
                        ));

        long totalEjemplares =
                ejemplarService.contarEjemplaresPorLibro(idLibro);

        long ejemplaresDisponibles =
                ejemplarService.contarEjemplaresDisponibles(idLibro);

        boolean disponible = ejemplaresDisponibles > 0;

        return new DisponibilidadLibroResponse(
                libro.getIdLibro(),
                libro.getTitulo(),
                totalEjemplares,
                ejemplaresDisponibles,
                disponible
        );
    }

    private EjemplarResponse convertirAResponse(Ejemplar ejemplar) {
        return new EjemplarResponse(
                ejemplar.getIdEjemplar(),
                ejemplar.getCodigo(),
                ejemplar.getEstado(),
                ejemplar.getLibro().getIdLibro(),
                ejemplar.getLibro().getTitulo()
        );
    }

    /** Compara sin mayúsculas ni tildes (el personal busca «reparacion» y encuentra «REPARACIÓN»). */
    private String normalizar(String texto) {
        if (texto == null) {
            return "";
        }
        return java.text.Normalizer.normalize(texto, java.text.Normalizer.Form.NFD)
                .replaceAll("\\p{M}", "")
                .toLowerCase(java.util.Locale.ROOT)
                .trim();
    }
}
