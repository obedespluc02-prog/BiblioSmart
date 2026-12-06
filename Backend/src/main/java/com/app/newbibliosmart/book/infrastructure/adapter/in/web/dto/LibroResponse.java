package com.app.newbibliosmart.book.infrastructure.adapter.in.web.dto;

import java.util.List;

/**
 * foto: nombre del archivo asociado al libro (null si no tiene).
 * La app construye GET /api/libros/{id}/foto para mostrarla.
 *
 * ejemplaresDisponibles: copias en estado DISPONIBLE. La app lo usa para
 * mostrar si el libro se puede prestar y para filtrar «solo disponibles».
 *
 * version: la app la reenvía en el PUT (bloqueo optimista, bloque 11).
 */
public record LibroResponse(
        Long idLibro,
        String titulo,
        String isbn,
        String categoria,
        List<String> autores,
        Integer anioPublicacion,
        String editorial,
        String foto,
        Long version,
        long ejemplaresDisponibles
) {}
