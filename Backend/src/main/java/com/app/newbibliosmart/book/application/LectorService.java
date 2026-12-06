package com.app.newbibliosmart.book.application;

import com.app.newbibliosmart.book.domain.Lector;
import com.app.newbibliosmart.book.domain.Usuario;
import com.app.newbibliosmart.book.infrastructure.adapter.out.persistence.LectorRepository;
import com.app.newbibliosmart.book.infrastructure.adapter.out.persistence.PrestamoRepository;
import com.app.newbibliosmart.book.infrastructure.adapter.out.persistence.ReservaRepository;
import com.app.newbibliosmart.book.infrastructure.adapter.out.persistence.SancionRepository;
import com.app.newbibliosmart.book.infrastructure.adapter.out.persistence.UsuarioRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;
import java.time.LocalDate;
import java.util.List;

@Service
@RequiredArgsConstructor
public class LectorService {

    private final LectorRepository lectorRepository;
    private final UsuarioRepository usuarioRepository;
    private final PrestamoRepository prestamoRepository;
    private final ReservaRepository reservaRepository;
    private final SancionRepository sancionRepository;
    private final AuditoriaService auditoriaService;
    private final SesionService sesionService;

    @Transactional
    public Lector registrar(Long idUsuario, String nroLector, String datosContacto) {
        Usuario usuario = usuarioRepository.findById(idUsuario).orElseThrow(() ->
                new IllegalArgumentException("Usuario no encontrado con ID: " + idUsuario));

        if (lectorRepository.existsByNroLector(nroLector)) {
            throw new IllegalArgumentException("Ya existe un lector con ese número: " + nroLector);
        }

        Lector lector = new Lector();
        lector.setUsuario(usuario);
        lector.setNroLector(nroLector);
        lector.setDatosContacto(datosContacto);
        lector.setFechaRegistro(LocalDate.now());
        Lector guardado = lectorRepository.save(lector);
        auditoriaService.registrar("LECTOR", guardado.getIdLector(), "CREAR");
        return guardado;
    }

    @Transactional(readOnly = true)
    public List<Lector> listar() {
        return lectorRepository.findAll();
    }

    @Transactional(readOnly = true)
    public Lector buscarPorId(Long id) {
        return lectorRepository.findById(id)
                .orElseThrow(() -> new IllegalArgumentException(
                        "Lector no encontrado con ID: " + id));
    }

    @Transactional
    public Lector actualizar(Long id, String nroLector, String datosContacto) {
        Lector lector = buscarPorId(id);

        if (!lector.getNroLector().equals(nroLector)
                && lectorRepository.existsByNroLector(nroLector)) {
            throw new IllegalArgumentException("Ya existe un lector con ese número: " + nroLector);
        }

        lector.setNroLector(nroLector);
        lector.setDatosContacto(datosContacto);
        Lector guardado = lectorRepository.save(lector);
        auditoriaService.registrar("LECTOR", id, "ACTUALIZAR");
        return guardado;
    }

    /**
     * Bloque 13: ficha del usuario del token. No recibe id: el backend lo saca
     * de la firma del JWT, asi un lector no puede consultar la ficha de otro.
     */
    @Transactional(readOnly = true)
    public Lector mio() {
        return sesionService.lectorActual();
    }

    /**
     * Bloque 13: el lector actualiza su propio contacto. El numero de lector y
     * el usuario vinculado NO se tocan: eso lo administra el personal.
     */
    @Transactional
    public Lector actualizarContactoPropio(String datosContacto) {
        Lector lector = sesionService.lectorActual();
        lector.setDatosContacto(datosContacto);
        Lector guardado = lectorRepository.save(lector);
        auditoriaService.registrar("LECTOR", lector.getIdLector(), "ACTUALIZAR_CONTACTO");
        return guardado;
    }

    @Transactional
    public void eliminar(Long id) {
        Lector lector = buscarPorId(id);

        if (prestamoRepository.existsByLector_IdLector(id)) {
            throw new ResponseStatusException(HttpStatus.CONFLICT,
                    "No se puede eliminar el lector porque tiene préstamos registrados.");
        }
        if (reservaRepository.existsByLector_IdLector(id)) {
            throw new ResponseStatusException(HttpStatus.CONFLICT,
                    "No se puede eliminar el lector porque tiene reservas registradas.");
        }
        if (sancionRepository.existsByLector_IdLector(id)) {
            throw new ResponseStatusException(HttpStatus.CONFLICT,
                    "No se puede eliminar el lector porque tiene sanciones registradas.");
        }

        lectorRepository.delete(lector);
        auditoriaService.registrar("LECTOR", id, "ELIMINAR");
    }
}
