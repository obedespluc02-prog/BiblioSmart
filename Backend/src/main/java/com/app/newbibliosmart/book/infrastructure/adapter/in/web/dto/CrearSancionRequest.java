package com.app.newbibliosmart.book.infrastructure.adapter.in.web.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import lombok.Getter;
import lombok.Setter;

import java.math.BigDecimal;
import java.time.LocalDate;

@Getter @Setter
public class CrearSancionRequest {
    @NotNull
    private Long idLector;
    private LocalDate fechaFinal;

    @NotBlank
    private String motivo;

    /** Importe opcional de la multa; si no se envía, la sanción solo bloquea. */
    private BigDecimal monto;
}
