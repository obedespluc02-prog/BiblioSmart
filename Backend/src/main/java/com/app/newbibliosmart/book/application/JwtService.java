package com.app.newbibliosmart.book.application;

import io.jsonwebtoken.Claims;
import io.jsonwebtoken.Jwts;
import io.jsonwebtoken.security.Keys;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

import javax.crypto.SecretKey;
import java.nio.charset.StandardCharsets;
import java.time.Instant;
import java.util.Date;

/**
 * Guía 11: emisión y lectura de tokens JWT (HS256).
 * El token incluye el usuario y su rol, y vence según
 * app.jwt.expiration-minutes.
 */
@Service
public class JwtService {

    private final SecretKey clave;
    private final long minutosExpiracion;

    public JwtService(
            @Value("${app.jwt.secret}") String secreto,
            @Value("${app.jwt.expiration-minutes:60}") long minutosExpiracion) {
        this.clave = Keys.hmacShaKeyFor(secreto.getBytes(StandardCharsets.UTF_8));
        this.minutosExpiracion = minutosExpiracion;
    }

    public String generarToken(String username, String rol) {
        Instant ahora = Instant.now();
        return Jwts.builder()
                .subject(username)
                .claim("rol", rol)
                .issuedAt(Date.from(ahora))
                .expiration(Date.from(ahora.plusSeconds(minutosExpiracion * 60)))
                .signWith(clave)
                .compact();
    }

    public String extraerUsername(String token) {
        return leerClaims(token).getSubject();
    }

    /** Rol incluido en el token (claim "rol"); lo usa el filtro para las authorities. */
    public String extraerRol(String token) {
        Object rol = leerClaims(token).get("rol");
        return rol == null ? null : rol.toString();
    }

    public long getExpiresInSeconds() {
        return minutosExpiracion * 60;
    }

    private Claims leerClaims(String token) {
        return Jwts.parser()
                .verifyWith(clave)
                .build()
                .parseSignedClaims(token)
                .getPayload();
    }
}
