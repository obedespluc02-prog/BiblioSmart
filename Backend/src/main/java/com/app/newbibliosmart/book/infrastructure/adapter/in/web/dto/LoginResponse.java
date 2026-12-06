package com.app.newbibliosmart.book.infrastructure.adapter.in.web.dto;

import lombok.AllArgsConstructor;
import lombok.Getter;

/** Guía 11: token entregado al móvil; expiresIn en segundos. */
@Getter
@AllArgsConstructor
public class LoginResponse {

    private String accessToken;
    private long expiresIn;
}
