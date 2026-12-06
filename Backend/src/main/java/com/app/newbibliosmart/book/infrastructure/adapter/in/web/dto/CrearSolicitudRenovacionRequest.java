package com.app.newbibliosmart.book.infrastructure.adapter.in.web.dto;

import jakarta.validation.constraints.NotNull;
import lombok.Getter;
import lombok.Setter;

@Getter @Setter
public class CrearSolicitudRenovacionRequest {

    @NotNull(message = "El ID del préstamo es obligatorio")
    private Long idPrestamo;
}
