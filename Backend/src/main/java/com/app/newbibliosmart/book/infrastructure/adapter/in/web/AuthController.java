package com.app.newbibliosmart.book.infrastructure.adapter.in.web;

import com.app.newbibliosmart.book.application.AuthService;
import com.app.newbibliosmart.book.infrastructure.adapter.in.web.dto.LoginRequest;
import com.app.newbibliosmart.book.infrastructure.adapter.in.web.dto.LoginResponse;
import com.app.newbibliosmart.book.infrastructure.adapter.in.web.dto.UsuarioActualResponse;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

/** Guía 11: endpoints de autenticación. */
@RestController
@RequestMapping("/api/auth")
@RequiredArgsConstructor
public class AuthController {

    private final AuthService authService;

    @PostMapping("/login")
    public LoginResponse login(@Valid @RequestBody LoginRequest request) {
        AuthService.TokenGenerado token =
                authService.iniciarSesion(request.getUsername(), request.getPassword());
        return new LoginResponse(token.accessToken(), token.expiresIn());
    }

    /** Quién está conectado: id, nombre, rol y ficha de lector si existe. */
    @GetMapping("/me")
    public UsuarioActualResponse me() {
        return authService.obtenerActual();
    }
}
