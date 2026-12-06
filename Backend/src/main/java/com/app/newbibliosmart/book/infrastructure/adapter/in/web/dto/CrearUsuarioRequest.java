package com.app.newbibliosmart.book.infrastructure.adapter.in.web.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import lombok.Getter;
import lombok.Setter;

@Getter @Setter
public class CrearUsuarioRequest {
    @NotNull
    private Long idRol;
    @NotBlank
    private String nombreCompleto;
    /** Texto heredado del esquema V1; si falta, se usa el username. */
    private String credenciales;
    @NotBlank
    private String estado;
    /** Login del usuario (obligatorio para poder iniciar sesión). */
    private String username;
    /** Contraseña en texto plano; el backend la cifra con BCrypt. */
    private String password;
    /** Versión leída por la app; el PUT la reenvía (bloqueo optimista). */
    private Long version;
}
