package com.app.newbibliosmart.book.application;

import com.app.newbibliosmart.book.domain.Autor;
import com.app.newbibliosmart.book.domain.Libro;
import com.app.newbibliosmart.book.domain.LibroAutor;
import com.app.newbibliosmart.book.infrastructure.adapter.out.persistence.AutorRepository;
import com.app.newbibliosmart.book.infrastructure.adapter.out.persistence.LibroAutorRepository;
import com.app.newbibliosmart.book.infrastructure.adapter.out.persistence.LibroRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.util.List;

@Service
@RequiredArgsConstructor
public class LibroAutorService {

    private final LibroAutorRepository libroAutorRepository;
    private final LibroRepository libroRepository;
    private final AutorRepository autorRepository;
    private final AuditoriaService auditoriaService;

    @Transactional
    public LibroAutor registrar(Long idLibro, Long idAutor) {

        Libro libro = libroRepository.findById(idLibro)
                .orElseThrow(() ->
                        new IllegalArgumentException(
                                "Libro no encontrado con ID: " + idLibro
                        ));

        Autor autor = autorRepository.findById(idAutor)
                .orElseThrow(() ->
                        new IllegalArgumentException(
                                "Autor no encontrado con ID: " + idAutor
                        ));

        if (libroAutorRepository.existsByLibro_IdLibroAndAutor_IdAutor(idLibro, idAutor)) {
            throw new ResponseStatusException(HttpStatus.CONFLICT,
                    "El autor ya está asignado a este libro.");
        }

        LibroAutor libroAutor = new LibroAutor(libro, autor);
        LibroAutor guardado = libroAutorRepository.save(libroAutor);

        auditoriaService.registrar("LIBRO_AUTOR", guardado.getIdLibroAutor(), "ASIGNAR_AUTOR");
        return guardado;
    }

    @Transactional(readOnly = true)
    public List<LibroAutor> listar() {
        return libroAutorRepository.findAll();
    }

    @Transactional(readOnly = true)
    public LibroAutor buscarPorId(Long id) {
        return libroAutorRepository.findById(id)
                .orElseThrow(() ->
                        new IllegalArgumentException(
                                "Relación Libro-Autor no encontrada con ID: " + id
                        ));
    }

    /**
     * Quita la relación libro-autor. La auditoría se registra sobre el LIBRO
     * (id_libro), que es el registro que el bibliotecario está editando.
     */
    @Transactional
    public void eliminar(Long id) {
        LibroAutor libroAutor = buscarPorId(id);
        Long idLibro = libroAutor.getLibro().getIdLibro();

        libroAutorRepository.delete(libroAutor);

        auditoriaService.registrar("LIBRO_AUTOR", idLibro, "QUITAR_AUTOR");
    }
    @Transactional(readOnly = true)
    public List<String> obtenerAutoresPorLibro(Long idLibro) {
        return libroAutorRepository.findByLibro_IdLibro(idLibro)
                .stream()
                .map(libroAutor -> libroAutor.getAutor().getNombre())
                .toList();
    }
}