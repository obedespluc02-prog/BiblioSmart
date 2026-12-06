package com.app.newbibliosmart.book.infrastructure.adapter.in.web;

import com.app.newbibliosmart.book.application.AuditoriaService;
import com.app.newbibliosmart.book.domain.Auditoria;
import com.app.newbibliosmart.book.infrastructure.adapter.in.web.dto.AuditoriaResponse;
import jakarta.servlet.http.HttpServletResponse;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.*;

import java.util.Comparator;
import java.util.List;

@RestController
@RequestMapping("/api/auditorias")
@RequiredArgsConstructor
public class AuditoriaController {

    private final AuditoriaService auditoriaService;

    @GetMapping
    public List<AuditoriaResponse> listar(
            @RequestParam(required = false) Integer page,
            @RequestParam(required = false) Integer size,
            HttpServletResponse response) {

        List<AuditoriaResponse> todos = auditoriaService.listar()
                .stream()
                // Bloque 12: mas reciente primero, para que la paginacion del movil
                // empiece por lo ultimo que ocurrio (page=0 = ultimos movimientos).
                .sorted(Comparator.comparing(Auditoria::getIdAuditoria).reversed())
                .map(this::convertirAResponse)
                .toList();

        return Paginacion.recortar(todos, page, size, response);
    }

    @GetMapping("/{id}")
    public AuditoriaResponse buscarPorId(@PathVariable Long id) {
        return convertirAResponse(auditoriaService.buscarPorId(id));
    }

    @GetMapping("/entidad/{entidadAfectada}")
    public List<AuditoriaResponse> listarPorEntidad(@PathVariable String entidadAfectada) {
        return auditoriaService.listarPorEntidad(entidadAfectada)
                .stream()
                .map(this::convertirAResponse)
                .toList();
    }

    @GetMapping("/usuario/{usuarioResponsable}")
    public List<AuditoriaResponse> listarPorUsuario(@PathVariable String usuarioResponsable) {
        return auditoriaService.listarPorUsuario(usuarioResponsable)
                .stream()
                .map(this::convertirAResponse)
                .toList();
    }

    private AuditoriaResponse convertirAResponse(Auditoria auditoria) {
        return new AuditoriaResponse(
                auditoria.getIdAuditoria(),
                auditoria.getEntidadAfectada(),
                auditoria.getIdRegistro(),
                auditoria.getAccion(),
                auditoria.getFechaHora(),
                auditoria.getUsuarioResponsable()
        );
    }
}
