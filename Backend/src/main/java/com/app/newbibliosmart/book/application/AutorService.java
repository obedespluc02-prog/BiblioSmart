package com.app.newbibliosmart.book.application;

import com.app.newbibliosmart.book.domain.Autor;
import com.app.newbibliosmart.book.infrastructure.adapter.out.persistence.AutorRepository;
import com.app.newbibliosmart.book.infrastructure.adapter.out.persistence.LibroAutorRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.util.List;

@Service
@RequiredArgsConstructor
public class AutorService {

    private final AutorRepository autorRepository;
    private final LibroAutorRepository libroAutorRepository;
    private final AuditoriaService auditoriaService;

    @Transactional
    public Autor registrar(String nombre) {
        Autor autor = new Autor(nombre);
        Autor guardado = autorRepository.save(autor);
        auditoriaService.registrar("AUTOR", guardado.getIdAutor(), "CREAR");
        return guardado;
    }

    @Transactional(readOnly = true)
    public List<Autor> listar() {
        return autorRepository.findAll();
    }

    @Transactional(readOnly = true)
    public Autor buscarPorId(Long id) {
        return autorRepository.findById(id)
                .orElseThrow(() ->
                        new IllegalArgumentException(
                                "Autor no encontrado con ID: " + id
                        ));
    }

    @Transactional
    public Autor actualizar(Long id, String nombre) {
        Autor autor = buscarPorId(id);
        autor.setNombre(nombre);
        Autor guardado = autorRepository.save(autor);
        auditoriaService.registrar("AUTOR", id, "ACTUALIZAR");
        return guardado;
    }

    @Transactional
    public void eliminar(Long id) {
        Autor autor = buscarPorId(id);
        if (libroAutorRepository.existsByAutor_IdAutor(id)) {
            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "No se puede eliminar el autor porque tiene libros asociados."
            );
        }
        autorRepository.delete(autor);
        auditoriaService.registrar("AUTOR", id, "ELIMINAR");
    }
}
