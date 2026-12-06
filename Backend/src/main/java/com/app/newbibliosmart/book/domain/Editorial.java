package com.app.newbibliosmart.book.domain;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.util.ArrayList;
import java.util.List;

@Entity
@Table(name = "editorial")
@Getter @Setter @NoArgsConstructor
public class Editorial {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "id_editorial")
    private Long id;

    @Column(nullable = false, unique = true)
    private String nombre;

    /**
     * Bloqueo optimista (bloque 11). Hibernate la incrementa en cada UPDATE y
     * compara al guardar: si otra transacción cambió la fila, lanza
     * OptimisticLockingFailureException y el PUT responde 409.
     */
    @Version
    @Column(name = "version", nullable = false)
    private Long version;

    // Se remueve 'cascade = CascadeType.ALL' y 'orphanRemoval = true'
    @OneToMany(mappedBy = "editorial")
    private List<Libro> libros = new ArrayList<>();

    public Editorial(String nombre) {
        this.nombre = nombre;
    }

    public void addLibro(Libro libro) {
        libros.add(libro);
        libro.setEditorial(this);
    }

    public void removeLibro(Libro libro) {
        libros.remove(libro);
        libro.setEditorial(null);
    }
}