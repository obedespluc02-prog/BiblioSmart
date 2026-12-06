package com.app.newbibliosmart.book.infrastructure.adapter.in.web;

import com.app.newbibliosmart.book.application.FotoLibroService;
import com.app.newbibliosmart.book.infrastructure.adapter.in.web.dto.FotoLibroResponse;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.multipart.MultipartFile;

/**
 * POST /api/libros/{id}/foto  -> sube y asocia la foto.
 * GET  /api/libros/{id}/foto  -> devuelve la imagen para mostrarla.
 */
@RestController
@RequestMapping("/api/libros")
@RequiredArgsConstructor
public class FotoLibroController {

    private final FotoLibroService fotoLibroService;

    @PostMapping(path = "/{id}/foto", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public ResponseEntity<FotoLibroResponse> subir(
            @PathVariable Long id,
            @RequestParam("foto") MultipartFile foto) {

        return ResponseEntity
                .status(HttpStatus.CREATED)
                .body(fotoLibroService.guardar(id, foto));
    }

    @GetMapping("/{id}/foto")
    public ResponseEntity<byte[]> descargar(@PathVariable Long id) {
        FotoLibroService.FotoArchivo archivo = fotoLibroService.obtener(id);

        return ResponseEntity.ok()
                .contentType(MediaType.parseMediaType(archivo.tipoContenido()))
                .header(HttpHeaders.CONTENT_DISPOSITION,
                        "inline; filename=\"" + archivo.nombre() + "\"")
                .body(archivo.contenido());
    }

    /** Quita la portada del libro (archivo + referencia en la base). */
    @DeleteMapping("/{id}/foto")
    public ResponseEntity<Void> eliminar(@PathVariable Long id) {
        fotoLibroService.eliminar(id);
        return ResponseEntity.noContent().build();
    }
}
