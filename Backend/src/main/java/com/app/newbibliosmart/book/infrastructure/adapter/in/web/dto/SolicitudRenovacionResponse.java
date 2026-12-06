package com.app.newbibliosmart.book.infrastructure.adapter.in.web.dto;

import lombok.AllArgsConstructor;
import lombok.Getter;

import java.time.LocalDate;

@Getter
@AllArgsConstructor
public class SolicitudRenovacionResponse {
    private Long id;
    private Long idPrestamo;
    private String tituloLibro;
    private String codigoEjemplar;
    private String nroLector;
    private String nombreLector;
    private LocalDate fechaSolicitud;
    private String estado;
    private LocalDate fechaResolucion;
    private String motivoRechazo;
    private LocalDate fechaVencimientoPrestamo;
    private String resueltoPor;
}
