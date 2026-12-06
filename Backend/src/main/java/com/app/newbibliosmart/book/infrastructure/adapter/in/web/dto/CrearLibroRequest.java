package com.app.newbibliosmart.book.infrastructure.adapter.in.web.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

/**
 * version: en el alta llega null; en el PUT la app envía la versión que leyó
 * para que el bloqueo optimista detecte si otra persona cambió el libro.
 */
public record CrearLibroRequest(
        @NotBlank(message = "El título es obligatorio")
        @Size(max = 150, message = "El título no puede superar los 150 caracteres")
        String titulo,

        @NotBlank(message = "El ISBN es obligatorio")
        @Size(max = 20, message = "El ISBN no puede superar los 20 caracteres")
        String isbn,

        @NotBlank(message = "La categoría es obligatoria")
        @Size(max = 80, message = "La categoría no puede superar los 80 caracteres")
        String categoria,

        @NotNull(message = "El año de publicación es obligatorio")
        Integer anioPublicacion,

        @NotBlank(message = "La editorial es obligatoria")
        @Size(max = 80, message = "La editorial no puede superar los 80 caracteres")
        String editorial,

        Long version
) {}
