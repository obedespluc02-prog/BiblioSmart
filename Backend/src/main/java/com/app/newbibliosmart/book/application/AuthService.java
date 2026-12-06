package com.app.newbibliosmart.book.application;

import com.app.newbibliosmart.book.domain.Lector;
import com.app.newbibliosmart.book.domain.Usuario;
import com.app.newbibliosmart.book.infrastructure.adapter.in.web.dto.UsuarioActualResponse;
import com.app.newbibliosmart.book.infrastructure.adapter.out.persistence.LectorRepository;
import com.app.newbibliosmart.book.infrastructure.adapter.out.persistence.UsuarioRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.security.authentication.BadCredentialsException;
import org.springframework.security.authentication.DisabledException;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.Optional;

/**
 * Guía 11: valida usuario y contraseña contra la tabla usuario
 * (contraseña cifrada con BCrypt) y entrega un token JWT.
 * Además expone el perfil del usuario conectado para GET /api/auth/me.
 */
@Service
@RequiredArgsConstructor
public class AuthService {

    private final UsuarioRepository usuarioRepository;
    private final LectorRepository lectorRepository;
    private final PasswordEncoder passwordEncoder;
    private final JwtService jwtService;
    private final SesionService sesionService;
    private final LoginAttemptService loginAttemptService;

    @Transactional(readOnly = true)
    public TokenGenerado iniciarSesion(String username, String password) {
        // 5 fallos consecutivos bloquean 15 minutos (HTTP 429).
        loginAttemptService.verificarPermitido(username);

        Usuario usuario = usuarioRepository.findByUsername(username)
                .orElseThrow(() -> {
                    loginAttemptService.registrarFallo(username);
                    return new BadCredentialsException("Usuario o contraseña incorrectos.");
                });

        if (usuario.getPasswordHash() == null
                || !passwordEncoder.matches(password, usuario.getPasswordHash())) {
            loginAttemptService.registrarFallo(username);
            throw new BadCredentialsException("Usuario o contraseña incorrectos.");
        }

        if (!"ACTIVO".equalsIgnoreCase(usuario.getEstado())) {
            throw new DisabledException("El usuario está inactivo.");
        }

        loginAttemptService.registrarExito(username);

        String token = jwtService.generarToken(
                usuario.getUsername(),
                usuario.getRol().getNombreRol());

        return new TokenGenerado(token, jwtService.getExpiresInSeconds());
    }

    /** Perfil del usuario del token: quien soy, que rol tengo y si soy lector. */
    @Transactional(readOnly = true)
    public UsuarioActualResponse obtenerActual() {
        Usuario usuario = sesionService.usuarioActual();
        Optional<Lector> lector = lectorRepository
                .findByUsuario_IdUsuario(usuario.getIdUsuario());

        return new UsuarioActualResponse(
                usuario.getIdUsuario(),
                usuario.getUsername(),
                usuario.getNombreCompleto(),
                usuario.getRol().getIdRol(),
                usuario.getRol().getNombreRol(),
                usuario.getEstado(),
                lector.map(Lector::getIdLector).orElse(null),
                lector.map(Lector::getNroLector).orElse(null));
    }

    /** Resultado interno del login; el controlador lo convierte al DTO de respuesta. */
    public record TokenGenerado(String accessToken, long expiresIn) {
    }
}
