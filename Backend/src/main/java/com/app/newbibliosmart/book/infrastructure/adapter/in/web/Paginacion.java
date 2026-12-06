package com.app.newbibliosmart.book.infrastructure.adapter.in.web;

import jakarta.servlet.http.HttpServletResponse;

import java.util.List;

/**
 * Paginación opcional y compatible con el cliente actual.
 *
 * Si la petición no envía "page" ni "size", devuelve la lista completa
 * (el mismo JSON de antes). Si los envía, recorta la lista y publica el
 * total en la cabecera X-Total-Count, así el móvil puede hacer scroll
 * infinito sin cambiar el formato de las respuestas.
 */
public final class Paginacion {

    private Paginacion() {
    }

    public static <T> List<T> recortar(List<T> elementos,
                                       Integer page,
                                       Integer size,
                                       HttpServletResponse response) {
        if (page == null && size == null) {
            return elementos;
        }

        int pagina = (page == null) ? 0 : page;
        int tamano = (size == null) ? 20 : size;

        if (pagina < 0) {
            throw new IllegalArgumentException("page no puede ser negativo.");
        }
        if (tamano < 1 || tamano > 200) {
            throw new IllegalArgumentException("size debe estar entre 1 y 200.");
        }

        response.setHeader("X-Total-Count", String.valueOf(elementos.size()));

        int desde = Math.min(pagina * tamano, elementos.size());
        int hasta = Math.min(desde + tamano, elementos.size());
        return elementos.subList(desde, hasta);
    }
}
