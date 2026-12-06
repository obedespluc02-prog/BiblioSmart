package com.app.newbibliosmart.book.domain;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

@Entity
@Table(name = "usuario")
@Getter @Setter @NoArgsConstructor
public class Usuario {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "id_usuario")
    private Long idUsuario;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "id_rol", nullable = false)
    private Rol rol;

    @Column(name = "nombre_completo", nullable = false, length = 160)
    private String nombreCompleto;

    @Column(name = "credenciales", nullable = false, length = 255)
    private String credenciales;

    // Guía 11: identificador de login y contraseña cifrada (columnas de V3).
    @Column(name = "username", length = 80)
    private String username;

    @Column(name = "password_hash", length = 100)
    private String passwordHash;

    @Column(name = "estado", nullable = false, length = 20)
    private String estado;

    /** Bloqueo optimista (bloque 11): evita pisar cambios de otra persona. */
    @Version
    @Column(name = "version", nullable = false)
    private Long version;

    public Usuario(Rol rol, String nombreCompleto, String credenciales, String estado) {
        this.rol = rol;
        this.nombreCompleto = nombreCompleto;
        this.credenciales = credenciales;
        this.estado = estado;
    }
}