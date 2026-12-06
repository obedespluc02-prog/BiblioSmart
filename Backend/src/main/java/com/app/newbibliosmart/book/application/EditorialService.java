package com.app.newbibliosmart.book.application;

import com.app.newbibliosmart.book.domain.Editorial;
import com.app.newbibliosmart.book.infrastructure.adapter.out.persistence.EditorialRepository;
import com.app.newbibliosmart.book.infrastructure.adapter.out.persistence.LibroRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.util.List;

@Service
@RequiredArgsConstructor
public class EditorialService {

    private final EditorialRepository editorialRepository;
    private final LibroRepository libroRepository; // Inyectamos el repositorio de libros
    private final AuditoriaService auditoriaService;

    @Transactional
    public Editorial registrar(String nombre) {
        Editorial editorial = new Editorial();
        editorial.setNombre(nombre);
        Editorial guardada = editorialRepository.save(editorial);
        // Bloque 17 (observación 5): antes el CRUD de editorial/libro no auditaba.
        auditoriaService.registrar("EDITORIAL", guardada.getId(), "CREAR");
        return guardada;
    }

    @Transactional(readOnly = true)
    public List<Editorial> listar() {
        return editorialRepository.findAll();
    }

    @Transactional(readOnly = true)
    public Editorial buscarPorId(Long id) {
        return editorialRepository.findById(id)
                .orElseThrow(() ->
                        new IllegalArgumentException(
                                "Editorial no encontrada con ID: " + id
                        )
                );
    }

    @Transactional
    public Editorial actualizar(Long id, String nuevoNombre, Long version) {
        Editorial editorial = buscarPorId(id);

        // Bloqueo optimista: si la app leyó una versión antigua, no se pisa.
        Versionado.verificar(editorial.getVersion(), version);

        editorial.setNombre(nuevoNombre);
        Editorial guardada = editorialRepository.save(editorial);
        auditoriaService.registrar("EDITORIAL", guardada.getId(), "ACTUALIZAR");
        return guardada;
    }

    @Transactional
    public void eliminar(Long id) {
        Editorial editorial = buscarPorId(id);

        // Validación previa: Si existen libros asociados a esta editorial
        if (libroRepository.existsByEditorialId(id)) { // O existsByEditorial(editorial) según tu repository
            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "No se puede eliminar la editorial porque tiene libros asociados."
            );
        }

        auditoriaService.registrar("EDITORIAL", id, "ELIMINAR");
        editorialRepository.delete(editorial);
    }
}