package com.app.newbibliosmart.book.infrastructure.adapter.in.web.dto;

/**
 * Respuesta de GET /api/auth/me.
 * idLector y nroLector son null cuando el usuario no tiene ficha de lector
 * (por ejemplo, un bibliotecario).
 */
public record UsuarioActualResponse(
        Long idUsuario,
        String username,
        String nombreCompleto,
        Long idRol,
        String rol,
        String estado,
        Long idLector,
        String nroLector
) {}
