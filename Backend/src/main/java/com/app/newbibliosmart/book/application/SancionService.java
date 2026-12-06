package com.app.newbibliosmart.book.application;

import com.app.newbibliosmart.book.domain.Lector;
import com.app.newbibliosmart.book.domain.Sancion;
import com.app.newbibliosmart.book.infrastructure.adapter.out.persistence.LectorRepository;
import com.app.newbibliosmart.book.infrastructure.adapter.out.persistence.SancionRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;

@Service @RequiredArgsConstructor
public class SancionService {

    private final SancionRepository sancionRepository;
    private final LectorRepository lectorRepository;
    private final AuditoriaService auditoriaService;

    /** Alta manual sin importe: la sanción solo bloquea nuevos préstamos. */
    @Transactional
    public Sancion registrar(
            Long idLector,
            LocalDate fechaFinal,
            String motivo) {
        return registrar(idLector, fechaFinal, motivo, BigDecimal.ZERO);
    }

    /** Alta con importe (manual o automática por mora). */
    @Transactional
    public Sancion registrar(
            Long idLector,
            LocalDate fechaFinal,
            String motivo,
            BigDecimal monto) {
        Lector lector = lectorRepository.findById(idLector).orElseThrow(() ->
                        new IllegalArgumentException("Lector no encontrado con ID: " + idLector));
        Sancion sancion = new Sancion();
        sancion.setLector(lector);
        sancion.setFechaInicio(LocalDate.now());
        sancion.setFechaFinal(fechaFinal);
        sancion.setMotivo(motivo);
        sancion.setEstado("ACTIVA");
        sancion.setMonto(monto == null ? BigDecimal.ZERO : monto);

        Sancion guardada = sancionRepository.save(sancion);
        auditoriaService.registrar("SANCION", guardada.getIdSancion(), "CREAR");
        return guardada;
    }

    @Transactional(readOnly = true)
    public List<Sancion> listar() {
        return listar(null);
    }

    /** Lista del personal con filtro opcional por lector. */
    @Transactional(readOnly = true)
    public List<Sancion> listar(Long idLector) {
        if (idLector == null) {
            return sancionRepository.findAll();
        }
        return sancionRepository.findByLector_IdLector(idLector);
    }

    @Transactional(readOnly = true)
    public Sancion buscarPorId(Long id) {
        return sancionRepository.findById(id).orElseThrow(() ->
                        new IllegalArgumentException("Sanción no encontrada con ID: " + id));
    }

    @Transactional(readOnly = true)
    public List<Sancion> listarPorLector(Long idLector) {
        if (!lectorRepository.existsById(idLector)) {
            throw new IllegalArgumentException("Lector no encontrado con ID: " + idLector);
        }

        return sancionRepository.findByLector_IdLector(idLector);
    }

    /** Marca una sanción como cumplida (deja de bloquear préstamos). */
    @Transactional
    public Sancion finalizar(Long id) {
        Sancion sancion = buscarPorId(id);
        if (!"ACTIVA".equals(sancion.getEstado())) {
            throw new IllegalArgumentException("Solo se pueden finalizar sanciones activas.");
        }
        sancion.setEstado("CUMPLIDA");
        if (sancion.getFechaFinal() == null) {
            sancion.setFechaFinal(LocalDate.now());
        }
        Sancion guardada = sancionRepository.save(sancion);
        auditoriaService.registrar("SANCION", id, "FINALIZAR");
        return guardada;
    }
}
