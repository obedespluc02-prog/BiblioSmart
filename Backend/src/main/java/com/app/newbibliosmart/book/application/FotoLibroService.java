package com.app.newbibliosmart.book.application;

import com.app.newbibliosmart.book.domain.Libro;
import com.app.newbibliosmart.book.infrastructure.adapter.in.web.dto.FotoLibroResponse;
import com.app.newbibliosmart.book.infrastructure.adapter.out.persistence.LibroRepository;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.stereotype.Service;
import org.springframework.web.multipart.MultipartFile;
import org.springframework.web.server.ResponseStatusException;

import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;
import java.util.UUID;

/**
 * Guarda una foto JPEG/PNG en la carpeta local configurada y la asocia al libro
 * (columna libro.foto_filename). Así la app puede volver a descargarla.
 *
 * - Verifica que el libro exista.
 * - Limita a 4 MB y valida los magic bytes, no solo el Content-Type.
 * - Genera un nombre UUID para evitar colisiones y rutas manipuladas.
 */
@Service
public class FotoLibroService {

    private static final long MAX_BYTES = 4L * 1024 * 1024;

    private final LibroRepository libroRepository;
    private final AuditoriaService auditoriaService;
    private final Path raiz;

    public FotoLibroService(
            LibroRepository libroRepository,
            AuditoriaService auditoriaService,
            @Value("${app.uploads.dir:archivos-dev}") String carpeta) {
        this.libroRepository = libroRepository;
        this.auditoriaService = auditoriaService;
        this.raiz = Paths.get(carpeta).toAbsolutePath().normalize();
    }

    public FotoLibroResponse guardar(Long libroId, MultipartFile foto) {
        if (libroId == null || libroId <= 0) {
            throw new IllegalArgumentException("Libro no encontrado con ID: " + libroId);
        }

        Libro libro = libroRepository.findById(libroId)
                .orElseThrow(() -> new IllegalArgumentException("Libro no encontrado con ID: " + libroId));

        if (foto == null || foto.isEmpty()) {
            throw new IllegalArgumentException("La foto está vacía.");
        }
        if (foto.getSize() > MAX_BYTES) {
            throw new IllegalArgumentException("La foto supera el límite de 4 MB.");
        }

        byte[] contenido;
        try {
            contenido = foto.getBytes();
        } catch (IOException exception) {
            throw new IllegalStateException("No se pudo leer la foto.", exception);
        }

        String tipo = detectarTipo(contenido);
        if (tipo == null) {
            throw new IllegalArgumentException("Formato no permitido: solo JPEG o PNG.");
        }

        String nombre = UUID.randomUUID() + (tipo.equals("image/png") ? ".png" : ".jpg");
        String anterior = libro.getFotoFilename();

        try {
            Files.createDirectories(raiz);
            Path destino = raiz.resolve(nombre).normalize();
            if (!destino.startsWith(raiz)) {
                throw new IllegalArgumentException("Ruta de archivo inválida.");
            }
            Files.write(destino, contenido);
        } catch (IOException exception) {
            throw new IllegalStateException("No se pudo guardar la foto.", exception);
        }

        // Asocia la foto con el libro y borra la anterior si existía.
        libro.setFotoFilename(nombre);
        libroRepository.save(libro);

        if (anterior != null && !anterior.isBlank()) {
            try {
                Path previa = raiz.resolve(anterior).normalize();
                if (previa.startsWith(raiz)) {
                    Files.deleteIfExists(previa);
                }
            } catch (IOException ignored) {
                // Si no se puede borrar la anterior, no se interrumpe la subida.
            }
        }

        return new FotoLibroResponse(nombre, contenido.length, libroId);
    }

    /**
     * Quita la portada: borra el archivo del disco y limpia libro.foto_filename.
     * Es idempotente si el libro no tenía foto (simplemente no hace nada).
     */
    public void eliminar(Long libroId) {
        Libro libro = libroRepository.findById(libroId)
                .orElseThrow(() -> new IllegalArgumentException("Libro no encontrado con ID: " + libroId));

        String nombre = libro.getFotoFilename();
        if (nombre != null && !nombre.isBlank()) {
            try {
                Path archivo = raiz.resolve(nombre).normalize();
                if (archivo.startsWith(raiz)) {
                    Files.deleteIfExists(archivo);
                }
            } catch (IOException exception) {
                throw new IllegalStateException("No se pudo borrar el archivo de la foto.", exception);
            }
        }

        libro.setFotoFilename(null);
        libroRepository.save(libro);
        auditoriaService.registrar("LIBRO", libroId, "ELIMINAR_FOTO");
    }

    /** Devuelve la foto del libro para mostrarla en la app. */
    public FotoArchivo obtener(Long libroId) {        Libro libro = libroRepository.findById(libroId)
                .orElseThrow(() -> new IllegalArgumentException("Libro no encontrado con ID: " + libroId));

        String nombre = libro.getFotoFilename();
        if (nombre == null || nombre.isBlank()) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND,
                    "El libro no tiene una foto registrada.");
        }

        Path archivo = raiz.resolve(nombre).normalize();
        if (!archivo.startsWith(raiz) || !Files.exists(archivo)) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND,
                    "El archivo de la foto no está disponible.");
        }

        try {
            byte[] contenido = Files.readAllBytes(archivo);
            String tipo = detectarTipo(contenido);
            return new FotoArchivo(
                    contenido,
                    tipo == null ? MediaType.APPLICATION_OCTET_STREAM_VALUE : tipo,
                    nombre);
        } catch (IOException exception) {
            throw new IllegalStateException("No se pudo leer la foto.", exception);
        }
    }

    /** Revisa los primeros bytes: no confía en el nombre ni en el Content-Type del cliente. */
    private String detectarTipo(byte[] bytes) {
        if (bytes.length >= 3
                && (bytes[0] & 0xFF) == 0xFF
                && (bytes[1] & 0xFF) == 0xD8
                && (bytes[2] & 0xFF) == 0xFF) {
            return "image/jpeg";
        }
        if (bytes.length >= 8
                && (bytes[0] & 0xFF) == 0x89
                && bytes[1] == 0x50
                && bytes[2] == 0x4E
                && bytes[3] == 0x47
                && bytes[4] == 0x0D
                && bytes[5] == 0x0A
                && bytes[6] == 0x1A
                && bytes[7] == 0x0A) {
            return "image/png";
        }
        return null;
    }

    public record FotoArchivo(byte[] contenido, String tipoContenido, String nombre) {
    }
}
