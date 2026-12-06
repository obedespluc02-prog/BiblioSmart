package com.app.newbibliosmart.book.application;

import com.app.newbibliosmart.book.domain.Rol;
import com.app.newbibliosmart.book.domain.Usuario;
import com.app.newbibliosmart.book.infrastructure.adapter.out.persistence.RolRepository;
import com.app.newbibliosmart.book.infrastructure.adapter.out.persistence.UsuarioRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.util.List;

@Service @RequiredArgsConstructor
public class UsuarioService {

    private final UsuarioRepository usuarioRepository;
    private final RolRepository rolRepository;
    private final PasswordEncoder passwordEncoder;
    private final AuditoriaService auditoriaService;
    private final SesionService sesionService;

    @Transactional
    public Usuario registrar(Long idRol,
                             String nombreCompleto,
                             String credenciales,
                             String estado,
                             String username,
                             String password) {

        Rol rol = rolRepository.findById(idRol).orElseThrow(() ->
                new IllegalArgumentException("Rol no encontrado con ID: " + idRol));

        if (password == null || password.isBlank()) {
            throw new IllegalArgumentException(
                    "La contraseña es obligatoria para crear un usuario que pueda iniciar sesión.");
        }

        String login = (username == null || username.isBlank())
                ? limpiarUsername(credenciales)
                : username.trim();

        if (login == null || login.isBlank()) {
            throw new IllegalArgumentException(
                    "El nombre de usuario es obligatorio para iniciar sesión.");
        }
        if (usuarioRepository.existsByUsername(login)) {
            throw new IllegalArgumentException("Ya existe un usuario con ese nombre de usuario: " + login);
        }

        Usuario usuario = new Usuario();
        usuario.setRol(rol);
        usuario.setNombreCompleto(nombreCompleto);
        usuario.setCredenciales((credenciales == null || credenciales.isBlank()) ? login : credenciales);
        usuario.setUsername(login);
        usuario.setPasswordHash(passwordEncoder.encode(password));
        usuario.setEstado(estado);

        Usuario guardado = usuarioRepository.save(usuario);
        auditoriaService.registrar("USUARIO", guardado.getIdUsuario(), "CREAR");
        return guardado;
    }

    @Transactional(readOnly = true)
    public List<Usuario> listar() {
        return usuarioRepository.findAll();
    }

    @Transactional(readOnly = true)
    public Usuario buscarPorId(Long id) {
        return usuarioRepository.findById(id)
                .orElseThrow(() ->
                        new IllegalArgumentException(
                                "Usuario no encontrado con ID: " + id
                        )
                );
    }

    @Transactional(readOnly = true)
    public List<Usuario> listarPorRol(Long idRol) {
        if (!rolRepository.existsById(idRol)) {
            throw new IllegalArgumentException("Rol no encontrado con ID: " + idRol);
        }
        return usuarioRepository.findByRol_IdRol(idRol);
    }

    @Transactional
    public Usuario actualizar(Long id,
                              Long idRol,
                              String nombreCompleto,
                              String estado,
                              String username,
                              String password,
                              Long version) {

        Usuario usuario = buscarPorId(id);

        // Bloqueo optimista: si la app leyó una versión antigua, no se pisa.
        Versionado.verificar(usuario.getVersion(), version);

        if (idRol != null) {
            Rol rol = rolRepository.findById(idRol).orElseThrow(() ->
                    new IllegalArgumentException("Rol no encontrado con ID: " + idRol));
            usuario.setRol(rol);
        }
        if (nombreCompleto != null && !nombreCompleto.isBlank()) {
            usuario.setNombreCompleto(nombreCompleto);
        }
        if (estado != null && !estado.isBlank()) {
            usuario.setEstado(estado);
        }
        if (username != null && !username.isBlank()) {
            String login = username.trim();
            if (!login.equals(usuario.getUsername()) && usuarioRepository.existsByUsername(login)) {
                throw new IllegalArgumentException("Ya existe un usuario con ese nombre de usuario: " + login);
            }
            usuario.setUsername(login);
        }
        if (password != null && !password.isBlank()) {
            usuario.setPasswordHash(passwordEncoder.encode(password));
        }

        Usuario guardado = usuarioRepository.save(usuario);
        auditoriaService.registrar("USUARIO", id, "ACTUALIZAR");
        return guardado;
    }

    /**
     * Bloque 13: el usuario autenticado cambia SU contrasena. Exige la actual:
     * un token robado no basta para quedarse con la cuenta.
     */
    @Transactional
    public void cambiarPasswordPropia(String passwordActual, String passwordNueva) {
        Usuario usuario = sesionService.usuarioActual();

        if (usuario.getPasswordHash() == null
                || !passwordEncoder.matches(passwordActual, usuario.getPasswordHash())) {
            throw new IllegalArgumentException("La contrasena actual no es correcta.");
        }
        if (passwordNueva == null || passwordNueva.length() < 8) {
            throw new IllegalArgumentException(
                    "La contrasena nueva debe tener al menos 8 caracteres.");
        }

        usuario.setPasswordHash(passwordEncoder.encode(passwordNueva));
        usuarioRepository.save(usuario);
        auditoriaService.registrar("USUARIO", usuario.getIdUsuario(), "CAMBIAR_PASSWORD");
    }

    @Transactional
    public void eliminar(Long id) {
        Usuario usuario = buscarPorId(id);

        if (id.equals(1L)) {
            throw new ResponseStatusException(HttpStatus.CONFLICT,
                    "No se puede eliminar el usuario administrador del sistema.");
        }

        usuarioRepository.delete(usuario);
        auditoriaService.registrar("USUARIO", id, "ELIMINAR");
    }

    private String limpiarUsername(String credenciales) {
        if (credenciales == null) {
            return null;
        }
        return credenciales.trim().toLowerCase().replaceAll("\\s+", ".");
    }
}
