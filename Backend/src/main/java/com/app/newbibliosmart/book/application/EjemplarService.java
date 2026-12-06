package com.app.newbibliosmart.book.application;

import com.app.newbibliosmart.book.domain.Ejemplar;
import com.app.newbibliosmart.book.domain.Libro;
import com.app.newbibliosmart.book.infrastructure.adapter.out.persistence.EjemplarRepository;
import com.app.newbibliosmart.book.infrastructure.adapter.out.persistence.LibroRepository;
import com.app.newbibliosmart.book.infrastructure.adapter.out.persistence.PrestamoRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.util.List;
import java.util.Locale;
import java.util.Set;

@Service
@RequiredArgsConstructor
public class EjemplarService {

    /** Estados admitidos para un ejemplar físico. */
    public static final Set<String> ESTADOS = Set.of(
            "DISPONIBLE", "PRESTADO", "RESERVADO", "REPARACION", "PERDIDO", "BAJA");

    private final EjemplarRepository ejemplarRepository;
    private final LibroRepository libroRepository;
    private final PrestamoRepository prestamoRepository;
    private final AuditoriaService auditoriaService;

    @Transactional
    public Ejemplar registrar(
            String codigo,
            Long idLibro) {

        Libro libro = libroRepository.findById(idLibro)
                .orElseThrow(() ->
                        new IllegalArgumentException(
                                "Libro no encontrado con ID: " + idLibro
                        ));

        Ejemplar ejemplar = new Ejemplar();

        ejemplar.setCodigo(codigo);
        ejemplar.setEstado("DISPONIBLE");
        ejemplar.setLibro(libro);

        Ejemplar guardado = ejemplarRepository.save(ejemplar);
        auditoriaService.registrar("EJEMPLAR", guardado.getIdEjemplar(), "CREAR");
        return guardado;
    }

    @Transactional(readOnly = true)
    public List<Ejemplar> listar() {
        return ejemplarRepository.findAll();
    }

    @Transactional(readOnly = true)
    public List<Ejemplar> listarPorLibro(Long idLibro) {
        if (!libroRepository.existsById(idLibro)) {
            throw new IllegalArgumentException("Libro no encontrado con ID: " + idLibro);
        }
        return ejemplarRepository.findByLibro_IdLibro(idLibro);
    }

    @Transactional(readOnly = true)
    public Ejemplar buscarPorId(Long id) {
        return ejemplarRepository.findById(id)
                .orElseThrow(() ->
                        new IllegalArgumentException(
                                "Ejemplar no encontrado con ID: " + id
                        )
                );
    }

    @Transactional
    public Ejemplar actualizar(Long id, String codigo) {
        Ejemplar ejemplar = buscarPorId(id);
        ejemplar.setCodigo(codigo);
        Ejemplar guardado = ejemplarRepository.save(ejemplar);
        auditoriaService.registrar("EJEMPLAR", id, "ACTUALIZAR");
        return guardado;
    }

    /**
     * Cambio manual de estado (por ejemplo BAJA o PERDIDO).
     * Un ejemplar con préstamo activo no puede cambiar de estado a mano.
     */
    @Transactional
    public Ejemplar cambiarEstado(Long id, String estado) {
        Ejemplar ejemplar = buscarPorId(id);

        String nuevoEstado = (estado == null) ? "" : estado.trim().toUpperCase(Locale.ROOT);
        if (!ESTADOS.contains(nuevoEstado)) {
            throw new IllegalArgumentException(
                    "Estado no válido. Use uno de: " + String.join(", ", ESTADOS));
        }

        boolean prestamoActivo = prestamoRepository
                .existsByEjemplar_IdEjemplarAndEstado(id, "ACTIVO");
        if (prestamoActivo) {
            throw new ResponseStatusException(HttpStatus.CONFLICT,
                    "El ejemplar tiene un préstamo activo; regístrelo como devuelto antes de cambiar su estado.");
        }

        ejemplar.setEstado(nuevoEstado);
        Ejemplar guardado = ejemplarRepository.save(ejemplar);
        auditoriaService.registrar("EJEMPLAR", id, "CAMBIAR_ESTADO");
        return guardado;
    }

    @Transactional
    public void eliminar(Long id) {
        Ejemplar ejemplar = buscarPorId(id);

        if (prestamoRepository.existsByEjemplar_IdEjemplarAndEstado(id, "ACTIVO")) {
            throw new ResponseStatusException(HttpStatus.CONFLICT,
                    "No se puede eliminar el ejemplar porque tiene un préstamo activo.");
        }
        if (prestamoRepository.existsByEjemplar_IdEjemplarAndEstado(id, "DEVUELTO")) {
            throw new ResponseStatusException(HttpStatus.CONFLICT,
                    "No se puede eliminar el ejemplar porque tiene historial de préstamos.");
        }

        ejemplarRepository.delete(ejemplar);
        auditoriaService.registrar("EJEMPLAR", id, "ELIMINAR");
    }

    @Transactional(readOnly = true)
    public long contarEjemplaresPorLibro(Long idLibro) {
        if (!libroRepository.existsById(idLibro)) {
            throw new IllegalArgumentException(
                    "Libro no encontrado con ID: " + idLibro
            );
        }
        return ejemplarRepository.countByLibro_IdLibro(idLibro);
    }

    @Transactional(readOnly = true)
    public long contarEjemplaresDisponibles(Long idLibro) {
        if (!libroRepository.existsById(idLibro)) {
            throw new IllegalArgumentException(
                    "Libro no encontrado con ID: " + idLibro
            );
        }
        return ejemplarRepository
                .countByLibro_IdLibroAndEstado(idLibro, "DISPONIBLE");
    }
}
