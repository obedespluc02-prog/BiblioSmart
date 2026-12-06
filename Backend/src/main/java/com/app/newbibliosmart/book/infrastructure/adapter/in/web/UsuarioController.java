package com.app.newbibliosmart.book.infrastructure.adapter.in.web;

import com.app.newbibliosmart.book.application.UsuarioService;
import com.app.newbibliosmart.book.domain.Usuario;
import com.app.newbibliosmart.book.infrastructure.adapter.in.web.dto.CambiarPasswordRequest;
import com.app.newbibliosmart.book.infrastructure.adapter.in.web.dto.CrearUsuarioRequest;
import com.app.newbibliosmart.book.infrastructure.adapter.in.web.dto.UsuarioResponse;
import jakarta.servlet.http.HttpServletResponse;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/usuarios")
@RequiredArgsConstructor
public class UsuarioController {

    private final UsuarioService usuarioService;

    @PostMapping
    public ResponseEntity<UsuarioResponse> registrar(
            @Valid @RequestBody CrearUsuarioRequest request) {

        Usuario usuario = usuarioService.registrar(
                request.getIdRol(),
                request.getNombreCompleto(),
                request.getCredenciales(),
                request.getEstado(),
                request.getUsername(),
                request.getPassword()
        );

        return ResponseEntity.status(HttpStatus.CREATED).body(convertirAResponse(usuario));
    }

    @GetMapping
    public List<UsuarioResponse> listar(
            @RequestParam(required = false) Integer page,
            @RequestParam(required = false) Integer size,
            HttpServletResponse response) {

        List<UsuarioResponse> todos = usuarioService.listar()
                .stream()
                .map(this::convertirAResponse)
                .toList();

        return Paginacion.recortar(todos, page, size, response);
    }

    @GetMapping("/{id}")
    public UsuarioResponse buscarPorId(@PathVariable Long id) {
        return convertirAResponse(usuarioService.buscarPorId(id));
    }

    @GetMapping("/rol/{idRol}")
    public List<UsuarioResponse> listarPorRol(@PathVariable Long idRol) {
        return usuarioService.listarPorRol(idRol)
                .stream()
                .map(this::convertirAResponse)
                .toList();
    }

    @PutMapping("/{id}")
    public UsuarioResponse actualizar(
            @PathVariable Long id,
            @Valid @RequestBody CrearUsuarioRequest request) {

        Usuario usuario = usuarioService.actualizar(
                id,
                request.getIdRol(),
                request.getNombreCompleto(),
                request.getEstado(),
                request.getUsername(),
                request.getPassword(),
                request.getVersion()
        );

        return convertirAResponse(usuario);
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> eliminar(@PathVariable Long id) {
        usuarioService.eliminar(id);
        return ResponseEntity.noContent().build();
    }

    /** Bloque 13: el usuario del token cambia SU contrasena (exige la actual). */
    @PutMapping("/mio/password")
    public ResponseEntity<Void> cambiarPassword(
            @Valid @RequestBody CambiarPasswordRequest request) {
        usuarioService.cambiarPasswordPropia(
                request.getPasswordActual(), request.getPasswordNueva());
        return ResponseEntity.noContent().build();
    }

    private UsuarioResponse convertirAResponse(Usuario usuario) {
        return new UsuarioResponse(
                usuario.getIdUsuario(),
                usuario.getRol().getIdRol(),
                usuario.getRol().getNombreRol(),
                usuario.getNombreCompleto(),
                usuario.getUsername(),
                usuario.getEstado(),
                usuario.getVersion()
        );
    }
}
