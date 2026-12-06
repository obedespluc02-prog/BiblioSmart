package com.app.newbibliosmart.config;

import com.app.newbibliosmart.book.domain.Rol;
import com.app.newbibliosmart.book.domain.Usuario;
import com.app.newbibliosmart.book.infrastructure.adapter.out.persistence.RolRepository;
import com.app.newbibliosmart.book.infrastructure.adapter.out.persistence.UsuarioRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.boot.CommandLineRunner;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;

/**
 * Guía 11: crea una sola vez el usuario de laboratorio.
 * Usuario: profesor   Contraseña: bibliosmart123
 * La contraseña se guarda cifrada con BCrypt, nunca en texto plano.
 */
@Slf4j
@Component
@RequiredArgsConstructor
public class DemoUserSeeder implements CommandLineRunner {

    private static final String USUARIO_DEMO = "profesor";
    private static final String CLAVE_DEMO = "bibliosmart123";

    private final UsuarioRepository usuarioRepository;
    private final RolRepository rolRepository;
    private final PasswordEncoder passwordEncoder;

    @Override
    public void run(String... args) {
        if (usuarioRepository.findByUsername(USUARIO_DEMO).isPresent()) {
            return;
        }

        Rol rol = rolRepository.findByNombreRol("BIBLIOTECARIO")
                .orElseGet(() -> rolRepository.save(
                        new Rol("BIBLIOTECARIO",
                                "Gestiona préstamos, devoluciones y reservas")));

        Usuario usuario = new Usuario(
                rol,
                "Profesor BiblioSmart",
                USUARIO_DEMO,
                "ACTIVO");
        usuario.setUsername(USUARIO_DEMO);
        usuario.setPasswordHash(passwordEncoder.encode(CLAVE_DEMO));

        usuarioRepository.save(usuario);
        log.info("Usuario demo creado: {} / {}", USUARIO_DEMO, CLAVE_DEMO);
    }
}
