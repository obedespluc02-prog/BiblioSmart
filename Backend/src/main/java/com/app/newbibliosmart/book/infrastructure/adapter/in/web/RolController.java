package com.app.newbibliosmart.book.infrastructure.adapter.in.web;

import com.app.newbibliosmart.book.application.RolService;
import com.app.newbibliosmart.book.domain.Rol;
import com.app.newbibliosmart.book.infrastructure.adapter.in.web.dto.CrearRolRequest;
import com.app.newbibliosmart.book.infrastructure.adapter.in.web.dto.RolResponse;
import jakarta.servlet.http.HttpServletResponse;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/roles")
@RequiredArgsConstructor
public class RolController {

    private final RolService rolService;

    @PostMapping
    public ResponseEntity<RolResponse> registrar(@Valid @RequestBody CrearRolRequest request) {
        Rol rol = rolService.registrar(request.getNombreRol(), request.getDescripcion());
        return ResponseEntity.status(HttpStatus.CREATED).body(convertirAResponse(rol));
    }

    @GetMapping
    public List<RolResponse> listar(
            @RequestParam(required = false) Integer page,
            @RequestParam(required = false) Integer size,
            HttpServletResponse response) {

        List<RolResponse> todos = rolService.listar()
                .stream()
                .map(this::convertirAResponse)
                .toList();

        return Paginacion.recortar(todos, page, size, response);
    }

    @GetMapping("/{id}")
    public RolResponse buscarPorId(@PathVariable Long id) {
        return convertirAResponse(rolService.buscarPorId(id));
    }

    @PutMapping("/{id}")
    public RolResponse actualizar(
            @PathVariable Long id,
            @Valid @RequestBody CrearRolRequest request) {

        return convertirAResponse(rolService.actualizar(id, request.getNombreRol(), request.getDescripcion()));
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> eliminar(@PathVariable Long id) {
        rolService.eliminar(id);
        return ResponseEntity.noContent().build();
    }

    private RolResponse convertirAResponse(Rol rol) {
        return new RolResponse(rol.getIdRol(), rol.getNombreRol(), rol.getDescripcion());
    }
}
