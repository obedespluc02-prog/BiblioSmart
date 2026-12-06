package com.app.newbibliosmart.book.application;

import com.app.newbibliosmart.book.domain.Rol;
import com.app.newbibliosmart.book.infrastructure.adapter.out.persistence.RolRepository;
import com.app.newbibliosmart.book.infrastructure.adapter.out.persistence.UsuarioRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.util.List;

@Service @RequiredArgsConstructor
public class RolService {

    private final RolRepository rolRepository;
    private final UsuarioRepository usuarioRepository;
    private final AuditoriaService auditoriaService;

    @Transactional
    public Rol registrar(String nombreRol, String descripcion) {
        String nombre = verificarNombreLibre(nombreRol, null);
        Rol rol = new Rol();
        rol.setNombreRol(nombre);
        rol.setDescripcion(descripcion);
        Rol guardado = rolRepository.save(rol);
        auditoriaService.registrar("ROL", guardado.getIdRol(), "CREAR");
        return guardado;
    }

    @Transactional(readOnly = true)
    public List<Rol> listar() {
        return rolRepository.findAll();
    }

    @Transactional(readOnly = true)
    public Rol buscarPorId(Long id) {
        return rolRepository.findById(id)
                .orElseThrow(() ->
                        new IllegalArgumentException(
                                "Rol no encontrado con ID: " + id
                        )
                );
    }

    @Transactional
    public Rol actualizar(Long id, String nombreRol, String descripcion) {
        Rol rol = buscarPorId(id);
        rol.setNombreRol(verificarNombreLibre(nombreRol, id));
        rol.setDescripcion(descripcion);
        Rol guardado = rolRepository.save(rol);
        auditoriaService.registrar("ROL", id, "ACTUALIZAR");
        return guardado;
    }

    @Transactional
    public void eliminar(Long id) {
        Rol rol = buscarPorId(id);

        if (usuarioRepository.existsByRol_IdRol(id)) {
            throw new ResponseStatusException(HttpStatus.CONFLICT,
                    "No se puede eliminar el rol porque tiene usuarios asignados.");
        }

        rolRepository.delete(rol);
        auditoriaService.registrar("ROL", id, "ELIMINAR");
    }

    /**
     * El nombre del rol debe ser único (bloque 17, observación 4): sin esto se
     * podían crear dos «LECTOR» y el JWT no sabría qué rol emiten. La
     * comparación no distingue mayúsculas; al editar se excluye el propio rol.
     * El índice ux_rol_nombre_rol (V9) es el respaldo ante peticiones simultáneas.
     * Devuelve el nombre ya recortado, listo para guardar.
     */
    private String verificarNombreLibre(String nombreRol, Long idExcluir) {
        String nombre = nombreRol == null ? "" : nombreRol.trim();
        boolean ocupado = idExcluir == null
                ? rolRepository.existsByNombreRolIgnoreCase(nombre)
                : rolRepository.existsByNombreRolIgnoreCaseAndIdRolNot(nombre, idExcluir);
        if (ocupado) {
            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "Ya existe un rol con ese nombre."
            );
        }
        return nombre;
    }
}
