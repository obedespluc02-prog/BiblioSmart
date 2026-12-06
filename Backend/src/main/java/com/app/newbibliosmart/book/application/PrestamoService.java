package com.app.newbibliosmart.book.application;

import com.app.newbibliosmart.book.domain.Ejemplar;
import com.app.newbibliosmart.book.domain.Lector;
import com.app.newbibliosmart.book.domain.Prestamo;
import com.app.newbibliosmart.book.domain.Reserva;
import com.app.newbibliosmart.book.infrastructure.adapter.out.persistence.EjemplarRepository;
import com.app.newbibliosmart.book.infrastructure.adapter.out.persistence.LectorRepository;
import com.app.newbibliosmart.book.infrastructure.adapter.out.persistence.PrestamoRepository;
import com.app.newbibliosmart.book.infrastructure.adapter.out.persistence.ReservaRepository;
import com.app.newbibliosmart.book.infrastructure.adapter.out.persistence.SancionRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.text.Normalizer;
import java.time.LocalDate;
import java.time.temporal.ChronoUnit;
import java.util.Comparator;
import java.util.List;
import java.util.Locale;

@Service
@RequiredArgsConstructor
public class PrestamoService {
    private final PrestamoRepository prestamoRepository;
    private final LectorRepository lectorRepository;
    private final EjemplarRepository ejemplarRepository;
    private final SancionRepository sancionRepository;
    private final AuditoriaService auditoriaService;
    private final ReservaRepository reservaRepository;
    private final ReservaService reservaService;
    private final SancionService sancionService;

    @Value("${bibliosmart.prestamo.plazo-dias}")
    private long plazoPrestamoDias;
    @Value("${bibliosmart.prestamo.maximos-por-lector}")
    private long maximosPrestamosPorLector;

    /** Importe que se suma a la sanción automática por cada día de mora. */
    @Value("${bibliosmart.sancion.tarifa-dia:1.00}")
    private BigDecimal tarifaMoraDia;

    @Transactional
    public Prestamo registrar(Long idLector, Long idEjemplar) {

        Lector lector = lectorRepository.findById(idLector)
                .orElseThrow(() ->
                        new IllegalArgumentException(
                                "Lector no encontrado con ID: " + idLector
                        )
                );
        boolean tieneSancionActiva =
                sancionRepository.existsByLector_IdLectorAndEstado(
                        idLector,
                        "ACTIVA"
                );

        if (tieneSancionActiva) {
            throw new IllegalArgumentException(
                    "La ficha " + lector.getNroLector()
                            + " tiene una sanción ACTIVA y no puede recibir préstamos. "
                            + "Finaliza la sanción antes de prestar.");
        }
        long prestamosActivos =
                prestamoRepository
                        .countByLector_IdLectorAndEstado(
                                idLector,
                                "ACTIVO"
                        );
        if (prestamosActivos >= maximosPrestamosPorLector) {
            throw new IllegalArgumentException(
                    "La ficha " + lector.getNroLector() + " alcanzó el máximo de "
                            + maximosPrestamosPorLector + " préstamos activos; "
                            + "debe devolver uno antes de llevarse otro.");
        }
        Ejemplar ejemplar = ejemplarRepository.findById(idEjemplar)
                .orElseThrow(() ->
                        new IllegalArgumentException(
                                "Ejemplar no encontrado con ID: " + idEjemplar
                        )
                );

        Long idLibro = ejemplar.getLibro().getIdLibro();
        boolean copiaApartada = "RESERVADO".equals(ejemplar.getEstado());

        // Reserva en curso (ACTIVA o PRIORIZADA) de ESTA ficha por ESTE libro.
        // Si existe, el préstamo la atiende aunque se entregue otra copia del libro:
        // la copia apartada se libera (o pasa a la siguiente reserva en espera).
        Reserva reservaEnCurso = reservaRepository
                .findFirstByLibro_IdLibroAndLector_IdLectorAndEstadoInOrderByFechaReservaDesc(
                        idLibro,
                        idLector,
                        List.of("PRIORIZADA", "ACTIVA"))
                .orElse(null);

        if (copiaApartada) {

            if (reservaEnCurso == null || !"PRIORIZADA".equals(reservaEnCurso.getEstado())) {

                throw new IllegalArgumentException(
                        "El ejemplar " + ejemplar.getCodigo() + " de «"
                                + ejemplar.getLibro().getTitulo()
                                + "» está apartado por una reserva priorizada "
                                + "de otro lector. Solo puede prestarse a quien "
                                + "tiene esa reserva; cancélala si debe entregarse "
                                + "a esta ficha.");
            }

        } else if (!"DISPONIBLE".equals(ejemplar.getEstado())) {

            throw new IllegalArgumentException(
                    "El ejemplar " + ejemplar.getCodigo() + " de «"
                            + ejemplar.getLibro().getTitulo() + "» está en estado "
                            + ejemplar.getEstado() + " y no se puede prestar.");
        }
        if (prestamoRepository
                .existsByEjemplar_IdEjemplarAndEstado(idEjemplar, "ACTIVO")) {

            throw new IllegalArgumentException(
                    "El ejemplar ya tiene un préstamo activo"
            );
        }
        LocalDate fechaPrestamo = LocalDate.now();
        Prestamo prestamo = new Prestamo();

        prestamo.setLector(lector);
        prestamo.setEjemplar(ejemplar);
        prestamo.setFechaPrestamo(fechaPrestamo);
        prestamo.setFechaVencimiento(
                fechaPrestamo.plusDays(plazoPrestamoDias)
        );
        prestamo.setEstado("ACTIVO");
        ejemplar.setEstado("PRESTADO");
        ejemplarRepository.save(ejemplar);
        Prestamo prestamoGuardado =
                prestamoRepository.save(prestamo);
        if (reservaEnCurso != null) {
            boolean estabaPriorizada = "PRIORIZADA".equals(reservaEnCurso.getEstado());
            reservaEnCurso.setEstado("ATENDIDA");
            reservaRepository.save(reservaEnCurso);
            // Si se entregó una copia distinta a la apartada, esa copia ya no debe
            // quedarse retenida: se libera o pasa a la siguiente reserva en espera.
            if (estabaPriorizada && !copiaApartada) {
                reservaService.liberarCopiaApartada(idLibro);
            }
        }
        auditoriaService.registrar(
                "PRESTAMO",
                prestamoGuardado.getIdPrestamo(),
                "CREAR"
        );
        return prestamoGuardado;
    }

    @Transactional(readOnly = true)
    public List<Prestamo> listar() {
        return listar(null, null);
    }

    /**
     * Lista del personal con filtros opcionales por estado y texto
     * (número de lector, código de ejemplar o título del libro).
     * El filtrado se hace antes de paginar, así «Mostrando X de Y» es real.
     */
    @Transactional(readOnly = true)
    public List<Prestamo> listar(String estado, String texto) {
        String estadoNormalizado = (estado == null)
                ? null
                : estado.trim().toUpperCase(Locale.ROOT);
        String buscado = normalizar(texto);

        return prestamoRepository.findAll().stream()
                .filter(prestamo -> estadoNormalizado == null
                        || estadoNormalizado.isBlank()
                        || estadoNormalizado.equals(prestamo.getEstado()))
                .filter(prestamo -> buscado.isEmpty()
                        || normalizar(prestamo.getLector().getNroLector()).contains(buscado)
                        || normalizar(prestamo.getEjemplar().getCodigo()).contains(buscado)
                        || normalizar(prestamo.getEjemplar().getLibro().getTitulo())
                                .contains(buscado))
                // Los préstamos en curso primero y, dentro de cada grupo, el más
                // reciente arriba: un alta nueva no puede quedar enterrada bajo el
                // historial de devoluciones.
                .sorted(Comparator
                        .comparingInt((Prestamo prestamo) ->
                                "ACTIVO".equals(prestamo.getEstado()) ? 0 : 1)
                        .thenComparing(Prestamo::getIdPrestamo, Comparator.reverseOrder()))
                .toList();
    }

    @Transactional(readOnly = true)
    public Prestamo buscarPorId(Long id) {
        return prestamoRepository.findById(id)
                .orElseThrow(() ->
                        new IllegalArgumentException(
                                "Préstamo no encontrado con ID: " + id
                        )
                );
    }

    @Transactional(readOnly = true)
    public List<Prestamo> listarPorLector(Long idLector) {
        if (!lectorRepository.existsById(idLector)) {
            throw new IllegalArgumentException(
                    "Lector no encontrado con ID: " + idLector);
        }
        return prestamoRepository.findByLector_IdLector(idLector).stream()
                .sorted(Comparator.comparing(Prestamo::getIdPrestamo).reversed())
                .toList();
    }

    @Transactional(readOnly = true)
    public List<Prestamo> listarPorEjemplar(Long idEjemplar) {
        if (!ejemplarRepository.existsById(idEjemplar)) {
            throw new IllegalArgumentException(
                    "Ejemplar no encontrado con ID: " + idEjemplar
            );
        }
        return prestamoRepository.findByEjemplar_IdEjemplar(idEjemplar);
    }
    @Transactional(readOnly = true)
    public List<Prestamo> listarEnMora() {
        return prestamoRepository.findByEstadoAndFechaVencimientoBefore(
                "ACTIVO",
                LocalDate.now()
        );
    }

    public long calcularDiasMora(Prestamo prestamo) {

        LocalDate fechaFinal;

        if (prestamo.getFechaDevolucion() != null) {
            fechaFinal = prestamo.getFechaDevolucion();
        } else {
            fechaFinal = LocalDate.now();
        }

        if (!fechaFinal.isAfter(prestamo.getFechaVencimiento())) {
            return 0;
        }

        return ChronoUnit.DAYS.between(
                prestamo.getFechaVencimiento(),
                fechaFinal
        );
    }

    @Transactional
    public Prestamo devolver(Long idPrestamo) {

        Prestamo prestamo = prestamoRepository.findById(idPrestamo)
                .orElseThrow(() ->
                        new IllegalArgumentException(
                                "Préstamo no encontrado con ID: " + idPrestamo
                        )
                );

        if ("DEVUELTO".equals(prestamo.getEstado())) {
            throw new IllegalArgumentException(
                    "El préstamo ya fue devuelto"
            );
        }

        prestamo.setFechaDevolucion(LocalDate.now());
        prestamo.setEstado("DEVUELTO");

        // Días de retraso al momento de devolver (0 si llegó a tiempo).
        long diasMora = calcularDiasMora(prestamo);

        Ejemplar ejemplar = prestamo.getEjemplar();

        Long idLibro = ejemplar.getLibro().getIdLibro();

        Reserva reservaPrioritaria =
                reservaRepository
                        .findFirstByLibro_IdLibroAndEstadoAndFechaLimiteRetiroGreaterThanEqualOrderByFechaReservaAsc(
                                idLibro,
                                "ACTIVA",
                                LocalDate.now()
                        )
                        .orElse(null);

        if (reservaPrioritaria != null) {

            ejemplar.setEstado("RESERVADO");

            reservaPrioritaria.setEstado("PRIORIZADA");
            reservaRepository.save(reservaPrioritaria);

        } else {

            ejemplar.setEstado("DISPONIBLE");
        }
        ejemplarRepository.save(ejemplar);

        // Sanción automática proporcional a los días de mora.
        if (diasMora > 0) {
            BigDecimal monto = tarifaMoraDia
                    .multiply(BigDecimal.valueOf(diasMora));
            sancionService.registrar(
                    prestamo.getLector().getIdLector(),
                    LocalDate.now().plusDays(diasMora),
                    "Devolución con " + diasMora + " día(s) de mora.",
                    monto
            );
        }

        Prestamo actualizado = prestamoRepository.save(prestamo);
        auditoriaService.registrar("PRESTAMO", actualizado.getIdPrestamo(), "DEVOLVER");
        return actualizado;
    }

    private String normalizar(String texto) {
        if (texto == null) {
            return "";
        }
        return Normalizer.normalize(texto, Normalizer.Form.NFD)
                .replaceAll("\\p{M}", "")
                .toLowerCase(Locale.ROOT)
                .trim();
    }
}
