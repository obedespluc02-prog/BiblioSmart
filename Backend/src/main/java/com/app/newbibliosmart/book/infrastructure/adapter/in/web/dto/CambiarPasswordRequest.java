package com.app.newbibliosmart.book.infrastructure.adapter.in.web.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import lombok.Getter;
import lombok.Setter;

/**
 * Bloque 13: cambio de contrasena del usuario autenticado.
 * Se exige la contrasena actual para que un token robado no pueda cambiarla.
 */
@Getter
@Setter
public class CambiarPasswordRequest {

    @NotBlank(message = "La contrasena actual es obligatoria")
    private String passwordActual;

    @NotBlank(message = "La contrasena nueva es obligatoria")
    @Size(min = 8, max = 100, message = "La contrasena nueva debe tener entre 8 y 100 caracteres")
    private String passwordNueva;
}
