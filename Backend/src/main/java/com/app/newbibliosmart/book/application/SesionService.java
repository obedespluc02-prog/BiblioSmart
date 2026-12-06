package com.app.newbibliosmart.book.application;

import com.app.newbibliosmart.book.domain.Lector;
import com.app.newbibliosmart.book.domain.Usuario;
import com.app.newbibliosmart.book.infrastructure.adapter.out.persistence.LectorRepository;
import com.app.newbibliosmart.book.infrastructure.adapter.out.persistence.UsuarioRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/**
 * Resuelve quien esta usando la API a partir del token JWT.
 * Evita que las pantallas tengan que enviar su propio id (nunca se confia en el cliente).
 */
@Service
@RequiredArgsConstructor
@Transactional(readOnly = true)
public class SesionService {

    private final UsuarioRepository usuarioRepository;
    private final LectorRepository lectorRepository;

    public String usernameActual() {
        Authentication autenticacion = SecurityContextHolder.getContext().getAuthentication();
        if (autenticacion == null || !autenticacion.isAuthenticated()) {
            return "SISTEMA";
        }
        String nombre = autenticacion.getName();
        if (nombre == null || nombre.isBlank() || "anonymousUser".equals(nombre)) {
            return "SISTEMA";
        }
        return nombre;
    }

    public Usuario usuarioActual() {
        String username = usernameActual();
        return usuarioRepository.findByUsername(username)
                .orElseThrow(() -> new IllegalArgumentException(
                        "Usuario autenticado no encontrado: " + username));
    }

    public Lector lectorActual() {
        String username = usernameActual();
        return lectorRepository.findByUsuario_Username(username)
                .orElseThrow(() -> new IllegalArgumentException(
                        "La cuenta " + username + " no tiene ficha de lector. "
                                + "Las reservas y los préstamos propios se registran sobre la "
                                + "ficha de lector, no sobre la cuenta que inicia sesión: un "
                                + "bibliotecario debe crearla (número de lector y contacto) "
                                + "antes de reservar o pedir préstamos."));
    }

    public boolean esBibliotecario() {
        Authentication autenticacion = SecurityContextHolder.getContext().getAuthentication();
        if (autenticacion == null) {
            return false;
        }
        return autenticacion.getAuthorities().stream()
                .anyMatch(autoridad ->
                        "ROLE_BIBLIOTECARIO".equals(autoridad.getAuthority())
                                || "ROLE_ADMINISTRADOR".equals(autoridad.getAuthority())
                                || "ROLE_ADMIN".equals(autoridad.getAuthority()));
    }
}
