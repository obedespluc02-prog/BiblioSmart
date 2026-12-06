package com.app.newbibliosmart.book.infrastructure.adapter.in.web.dto;

import jakarta.validation.constraints.NotNull;

/** Reserva hecha por el lector conectado: el backend resuelve quién es. */
public record CrearReservaPropiaRequest(
        @NotNull(message = "El libro es obligatorio")
        Long idLibro
) {}
