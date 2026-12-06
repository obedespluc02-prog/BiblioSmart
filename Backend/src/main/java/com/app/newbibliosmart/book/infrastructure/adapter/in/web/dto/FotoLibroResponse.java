package com.app.newbibliosmart.book.infrastructure.adapter.in.web.dto;

public record FotoLibroResponse(
        String filename,
        long size,
        Long libroId
) {}
