package com.app.newbibliosmart.book.domain;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.time.LocalDate;

/**
 * Guía 16: solicitud de renovación con aprobación.
 *
 * El lector ya no renueva directamente: crea una solicitud PENDIENTE. El
 * bibliotecario o administrador la aprueba (crea la {@link Renovacion} y
 * extiende la fecha) o la rechaza. Solo puede haber una PENDIENTE por préstamo
 * (lo garantiza un índice único parcial en la base).
 */
@Entity
@Table(name = "solicitud_renovacion")
@Getter @Setter @NoArgsConstructor
public class SolicitudRenovacion {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "id_solicitud")
    private Long idSolicitud;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "id_prestamo", nullable = false)
    private Prestamo prestamo;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "id_lector", nullable = false)
    private Lector lector;

    @Column(name = "fecha_solicitud", nullable = false)
    private LocalDate fechaSolicitud;

    @Column(name = "estado", nullable = false, length = 20)
    private String estado;

    @Column(name = "fecha_resolucion")
    private LocalDate fechaResolucion;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "id_usuario_resuelve")
    private Usuario usuarioResuelve;

    @Column(name = "motivo_rechazo", length = 300)
    private String motivoRechazo;

    public SolicitudRenovacion(
            Prestamo prestamo,
            Lector lector,
            LocalDate fechaSolicitud,
            String estado) {
        this.prestamo = prestamo;
        this.lector = lector;
        this.fechaSolicitud = fechaSolicitud;
        this.estado = estado;
    }
}
