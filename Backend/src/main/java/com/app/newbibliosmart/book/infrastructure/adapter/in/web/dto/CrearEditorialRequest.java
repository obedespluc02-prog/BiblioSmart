package com.app.newbibliosmart.book.infrastructure.adapter.in.web.dto;

import jakarta.validation.constraints.NotBlank;
import lombok.Getter;
import lombok.Setter;

@Getter @Setter
public class CrearEditorialRequest {
    @NotBlank(message = "El nombre de la editorial es obligatorio")
    private String nombre;

    /**
     * Versión leída por la app. En el alta llega null; en el PUT es obligatoria
     * en la práctica para que el bloqueo optimista detecte cambios ajenos.
     */
    private Long version;
}
