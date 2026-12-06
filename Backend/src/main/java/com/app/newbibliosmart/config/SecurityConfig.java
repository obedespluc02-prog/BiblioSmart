package com.app.newbibliosmart.config;

import com.app.newbibliosmart.book.application.JwtService;
import com.app.newbibliosmart.book.infrastructure.adapter.in.security.JwtAuthFilter;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.http.HttpMethod;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.http.SessionCreationPolicy;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.security.web.authentication.UsernamePasswordAuthenticationFilter;

import java.nio.charset.StandardCharsets;

/**
 * Configuracion de seguridad.
 *
 * app.auth.enabled=false (por defecto): todo publico, igual que antes.
 * app.auth.enabled=true: /api/** exige "Authorization: Bearer <token>" y ademas
 * aplica el rol del token:
 *   - Lectura del catalogo (libros, autores, editoriales, ejemplares): cualquier sesion.
 *   - Lo propio del lector (prestamos, reservas y sanciones "mias"): cualquier sesion.
 *   - Datos personales y movimientos de otros (usuarios, lectores, prestamos, reservas,
 *     sanciones, roles, auditoria): BIBLIOTECARIO o ADMINISTRADOR.
 *   - Reservas propias (crear, cancelar) y renovacion propia: cualquier usuario autenticado,
 *     con comprobacion de propiedad en el servicio.
 *   - Resto de escrituras (POST/PUT/PATCH/DELETE): BIBLIOTECARIO o ADMIN.
 */
@Configuration
public class SecurityConfig {

    private final JwtService jwtService;
    private final boolean authEnabled;

    public SecurityConfig(JwtService jwtService,
                          @Value("${app.auth.enabled:false}") boolean authEnabled) {
        this.jwtService = jwtService;
        this.authEnabled = authEnabled;
    }

    @Bean
    public PasswordEncoder passwordEncoder() {
        return new BCryptPasswordEncoder();
    }

    @Bean
    public SecurityFilterChain securityFilterChain(HttpSecurity http) throws Exception {
        http.csrf(csrf -> csrf.disable())
                .formLogin(form -> form.disable())
                .httpBasic(basic -> basic.disable())
                .logout(logout -> logout.disable());

        if (!authEnabled) {
            http.authorizeHttpRequests(auth -> auth.anyRequest().permitAll());
            return http.build();
        }

        http.sessionManagement(sesion ->
                        sesion.sessionCreationPolicy(SessionCreationPolicy.STATELESS))
                .authorizeHttpRequests(auth -> auth
                        .requestMatchers("/api/auth/login").permitAll()
                        .requestMatchers("/v3/api-docs/**", "/swagger-ui/**", "/swagger-ui.html").permitAll()
                        .requestMatchers("/actuator/health").permitAll()
                        .requestMatchers("/error").permitAll()
                        // Lo propio del lector: siempre permitido (debe ir antes del bloque general).
                        .requestMatchers(HttpMethod.GET, "/api/prestamos/mios",
                                "/api/reservas/mias", "/api/sanciones/mias",
                                "/api/solicitudes-renovacion/mias",
                                "/api/lectores/mio").authenticated()
                        // Auditoria: solo ADMINISTRADOR (traza de todos los usuarios).
                        .requestMatchers(HttpMethod.GET,
                                "/api/auditorias", "/api/auditorias/**")
                        .hasRole("ADMINISTRADOR")
                        // Roles: se leen para asignar uno al usuario (personal), pero
                        // crear/editar/borrar un rol es configuracion del sistema.
                        .requestMatchers(HttpMethod.POST,
                                "/api/roles", "/api/roles/**").hasRole("ADMINISTRADOR")
                        .requestMatchers(HttpMethod.PUT,
                                "/api/roles/**").hasRole("ADMINISTRADOR")
                        .requestMatchers(HttpMethod.DELETE,
                                "/api/roles/**").hasRole("ADMINISTRADOR")
                        // Datos personales, movimientos de otros y configuracion: solo personal.
                        // Los roles se leen al crear un usuario, por eso los ve el personal;
                        // el modulo de roles de la app queda para ADMINISTRADOR.
                        .requestMatchers(HttpMethod.GET,
                                "/api/usuarios", "/api/usuarios/**",
                                "/api/lectores", "/api/lectores/**",
                                "/api/prestamos", "/api/prestamos/**",
                                "/api/reservas", "/api/reservas/**",
                                "/api/sanciones", "/api/sanciones/**",
                                "/api/solicitudes-renovacion",
                                "/api/solicitudes-renovacion/**",
                                "/api/roles", "/api/roles/**")
                        .hasAnyRole("BIBLIOTECARIO", "ADMINISTRADOR", "ADMIN")
                        // Catalogo: cualquier sesion valida (el lector necesita ver libros y ejemplares).
                        .requestMatchers(HttpMethod.GET, "/api/**").authenticated()
                        // Un lector solo toca SUS reservas y SUS solicitudes de renovacion. Los
                        // servicios comprueban ademas que el registro pertenezca al lector del token.
                        // La devolucion de un prestamo NO es autoservicio: la registra el
                        // personal cuando recibe el ejemplar (queda en el bloque de abajo).
                        .requestMatchers(HttpMethod.POST, "/api/reservas/mias",
                                "/api/solicitudes-renovacion/mias").authenticated()
                        .requestMatchers(HttpMethod.DELETE, "/api/reservas/mias/*").authenticated()
                        // Bloque 13: autoservicio (contacto y contrasena propios). El
                        // servicio comprueba la propiedad contra la ficha del token.
                        .requestMatchers(HttpMethod.PUT,
                                "/api/lectores/mio", "/api/usuarios/mio/password").authenticated()
                        // Escrituras administrativas: solo bibliotecario o administrador.
                        .requestMatchers("/api/**").hasAnyRole("BIBLIOTECARIO", "ADMINISTRADOR", "ADMIN")
                        .anyRequest().permitAll())
                .exceptionHandling(ex -> ex
                        .authenticationEntryPoint((request, response, authException) ->
                                escribirError(response, HttpStatus.UNAUTHORIZED,
                                        "Token invalido o ausente."))
                        .accessDeniedHandler((request, response, accessDeniedException) ->
                                escribirError(response, HttpStatus.FORBIDDEN,
                                        "No tiene permisos para esta operacion.")))
                .addFilterBefore(new JwtAuthFilter(jwtService),
                        UsernamePasswordAuthenticationFilter.class);

        return http.build();
    }

    private void escribirError(jakarta.servlet.http.HttpServletResponse response,
                               HttpStatus estado,
                               String mensaje) throws java.io.IOException {
        response.setStatus(estado.value());
        response.setContentType(MediaType.APPLICATION_JSON_VALUE);
        response.setCharacterEncoding(StandardCharsets.UTF_8.name());
        response.getWriter().write(
                "{\"estado\":" + estado.value()
                        + ",\"error\":\"" + estado.getReasonPhrase()
                        + "\",\"mensaje\":\"" + mensaje + "\"}");
    }
}
