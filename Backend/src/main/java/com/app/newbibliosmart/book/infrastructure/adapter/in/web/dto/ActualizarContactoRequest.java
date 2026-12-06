package com.app.newbibliosmart.book.infrastructure.adapter.in.web.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import lombok.Getter;
import lombok.Setter;

/**
 * Bloque 13: el lector autenticado cambia SUS datos de contacto.
 * El id sale del token; el movil no lo envia.
 */
@Getter
@Setter
public class ActualizarContactoRequest {

    @NotBlank(message = "Los datos de contacto son obligatorios")
    @Size(max = 255, message = "El contacto no puede superar 255 caracteres")
    private String datosContacto;
}
