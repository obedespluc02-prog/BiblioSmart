package com.app.newbibliosmart.book.infrastructure.adapter.in.web.dto;

import lombok.AllArgsConstructor;
import lombok.Getter;

@Getter @AllArgsConstructor
public class EditorialResponse {
    private Long id;
    private String nombre;
    /** Versión actual: la app la reenvía en el PUT (bloqueo optimista). */
    private Long version;
}
