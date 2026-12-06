package com.app.newbibliosmart.book.infrastructure.adapter.in.web.dto;

import jakarta.validation.constraints.Size;
import lombok.Getter;
import lombok.Setter;

@Getter @Setter
public class RechazarSolicitudRenovacionRequest {

    @Size(max = 300, message = "El motivo no puede superar 300 caracteres")
    private String motivo;
}
