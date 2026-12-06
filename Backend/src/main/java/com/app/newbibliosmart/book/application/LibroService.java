package com.app.newbibliosmart.book.application;

import com.app.newbibliosmart.book.infrastructure.adapter.out.persistence.LibroAutorRepository;
import com.app.newbibliosmart.book.domain.Editorial;
import com.app.newbibliosmart.book.domain.Libro;
import com.app.newbibliosmart.book.infrastructure.adapter.out.persistence.EditorialRepository;
import com.app.newbibliosmart.book.infrastructure.adapter.out.persistence.LibroRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.ArrayList;
import java.util.Optional;

@Service
@RequiredArgsConstructor
public class LibroService {

    private final LibroRepository libroRepository;
    private final EditorialRepository editorialRepository;
    private final LibroAutorRepository libroAutorRepository;
    private final AuditoriaService auditoriaService;

    @Transactional
    public Libro registrar(String titulo, String isbn, String categoria, Integer anioPublicacion, String nombreEditorial) {
        Editorial editorial = editorialPorNombre(nombreEditorial);

        Libro libro = new Libro();

        libro.setTitulo(titulo);
        libro.setIsbn(isbn);
        libro.setCategoria(categoria);
        libro.setAnioPublicacion(anioPublicacion);
        libro.setEditorial(editorial);

        Libro guardado = libroRepository.save(libro);
        // Bloque 17 (observación 5): antes el CRUD de libro no auditaba.
        auditoriaService.registrar("LIBRO", guardado.getIdLibro(), "CREAR");
        return guardado;
    }

    @Transactional(readOnly = true)
    public List<Libro> listar() {
        return libroRepository.findAll();
    }

    @Transactional(readOnly = true)
    public Libro buscarPorId(Long id) {
        return libroRepository.findById(id)
                .orElseThrow(() ->
                        new IllegalArgumentException(
                                "Libro no encontrado con ID: " + id
                        ));
    }

    // --- MÉTODOS AÑADIDOS PARA COMPLETAR EL CRUD ---

    @Transactional
    public Libro actualizar(Long id, String titulo, String isbn, String categoria, Integer anioPublicacion, String nombreEditorial, Long version) {
        Libro libroExistente = buscarPorId(id);

        // Bloqueo optimista: si la app leyó una versión antigua, no se pisa.
        Versionado.verificar(libroExistente.getVersion(), version);

        Editorial editorial = editorialPorNombre(nombreEditorial);

        libroExistente.setTitulo(titulo);
        libroExistente.setIsbn(isbn);
        libroExistente.setCategoria(categoria);
        libroExistente.setAnioPublicacion(anioPublicacion);
        libroExistente.setEditorial(editorial);

        Libro guardado = libroRepository.save(libroExistente);
        auditoriaService.registrar("LIBRO", guardado.getIdLibro(), "ACTUALIZAR");
        return guardado;
    }

    @Transactional
    public void eliminar(Long id) {
        Libro libro = buscarPorId(id);
        auditoriaService.registrar("LIBRO", id, "ELIMINAR");
        libroRepository.delete(libro);
    }

    /**
     * Busca la editorial por nombre o la crea (comportamiento histórico de esta
     * app: la editorial viaja por nombre). Si la crea, también queda en auditoría
     * como EDITORIAL/CREAR, porque si no esa fila aparecía sin ningún registro.
     */
    private Editorial editorialPorNombre(String nombreEditorial) {
        Optional<Editorial> existente = editorialRepository.findByNombre(nombreEditorial);
        if (existente.isPresent()) {
            return existente.get();
        }
        Editorial creada = editorialRepository.save(new Editorial(nombreEditorial));
        auditoriaService.registrar("EDITORIAL", creada.getId(), "CREAR");
        return creada;
    }

    // ------------------------------------------------

    @Transactional(readOnly = true)
    public List<Libro> buscarCatalogo(String texto) {
        List<Libro> resultados = new ArrayList<>();
        agregarSinDuplicados(
                resultados,
                libroRepository.findByTituloContainingIgnoreCase(texto)
        );
        agregarSinDuplicados(
                resultados,
                libroRepository.findByCategoriaContainingIgnoreCase(texto)
        );
        libroRepository.findByIsbn(texto)
                .ifPresent(libro ->
                        agregarSinDuplicado(resultados, libro)
                );
        libroAutorRepository
                .findByAutor_NombreContainingIgnoreCase(texto)
                .forEach(libroAutor ->
                        agregarSinDuplicado(
                                resultados,
                                libroAutor.getLibro()
                        )
                );
        return resultados;
    }

    private void agregarSinDuplicados(
            List<Libro> resultados,
            List<Libro> libros) {
        for (Libro libro : libros) {
            agregarSinDuplicado(resultados, libro);
        }
    }

    private void agregarSinDuplicado(
            List<Libro> resultados,
            Libro libro) {
        boolean existe = false;
        for (Libro resultado : resultados) {
            if (resultado.getIdLibro().equals(libro.getIdLibro())) {
                existe = true;
                break;
            }
        }
        if (!existe) {
            resultados.add(libro);
        }
    }
}