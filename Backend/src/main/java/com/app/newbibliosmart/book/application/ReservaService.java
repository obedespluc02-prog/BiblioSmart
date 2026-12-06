package com.app.newbibliosmart.book.application;

import com.app.newbibliosmart.book.domain.Ejemplar;
import com.app.newbibliosmart.book.domain.Lector;
import com.app.newbibliosmart.book.domain.Libro;
import com.app.newbibliosmart.book.domain.Prestamo;
import com.app.newbibliosmart.book.domain.Reserva;
import com.app.newbibliosmart.book.infrastructure.adapter.out.persistence.EjemplarRepository;
import com.app.newbibliosmart.book.infrastructure.adapter.out.persistence.LectorRepository;
import com.app.newbibliosmart.book.infrastructure.adapter.out.persistence.LibroRepository;
import com.app.newbibliosmart.book.infrastructure.adapter.out.persistence.PrestamoRepository;
import com.app.newbibliosmart.book.infrastructure.adapter.out.persistence.ReservaRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.time.LocalDate;
import java.util.List;
import java.util.Locale;
import java.util.Optional;

/**
 * Etapa 16, bloque 17: la reserva aparta una copia de verdad.
 *
 * Reglas:
 *  - Si hay un ejemplar DISPONIBLE, la reserva nace PRIORIZADA y esa copia pasa
 *    a RESERVADO. El lector tiene el plazo de retiro para llevársela.
 *  - Si no hay copias libres, la reserva nace ACTIVA y espera a que se devuelva
 *    una (PrestamoService la promociona a PRIORIZADA).
 *  - Un lector no puede tener dos reservas en curso del mismo libro ni reservar
 *    un libro que ya tiene en préstamo.
 *  - Hay un tope de reservas en curso por lector.
 *  - Al cancelar o vencer una PRIORIZADA se libera la copia y, si hay otra
 *    reserva ACTIVA, esa pasa a PRIORIZADA conservando la copia.
 */
@Service
@RequiredArgsConstructor
public class ReservaService {

    private static final List<String> ESTADOS_EN_CURSO = List.of("ACTIVA", "PRIORIZADA");

    private final ReservaRepository reservaRepository;
    private final LibroRepository libroRepository;
    private final LectorRepository lectorRepository;
    private final EjemplarRepository ejemplarRepository;
    private final PrestamoRepository prestamoRepository;
    private final AuditoriaService auditoriaService;
    private final SesionService sesionService;

    @Value("${bibliosmart.reserva.plazo-retiro-dias}")
    private long plazoRetiroDias;

    @Value("${bibliosmart.reserva.maximas-por-lector:3}")
    private long maximasReservasPorLector;

    @Transactional
    public Reserva registrar(Long idLector, Long idLibro) {

        Lector lector = lectorRepository.findById(idLector)
                .orElseThrow(() ->
                        new IllegalArgumentException("Lector no encontrado"));

        Libro libro = libroRepository.findById(idLibro)
                .orElseThrow(() ->
                        new IllegalArgumentException("Libro no encontrado"));

        Optional<Reserva> reservaEnCurso = reservaRepository
                .findFirstByLibro_IdLibroAndLector_IdLectorAndEstadoInOrderByFechaReservaDesc(
                        idLibro, idLector, ESTADOS_EN_CURSO);
        if (reservaEnCurso.isPresent()) {
            Reserva otra = reservaEnCurso.get();
            throw new IllegalArgumentException(
                    "La ficha " + lector.getNroLector() + " ya tiene una reserva en curso de «"
                            + libro.getTitulo() + "» (#" + otra.getIdReserva() + ", "
                            + otra.getEstado() + ", retirar antes del "
                            + otra.getFechaLimiteRetiro() + ").");
        }

        Optional<Prestamo> prestamoActivo = prestamoRepository
                .findFirstByLector_IdLectorAndEjemplar_Libro_IdLibroAndEstadoOrderByFechaPrestamoDesc(
                        idLector, idLibro, "ACTIVO");
        if (prestamoActivo.isPresent()) {
            Prestamo prestamo = prestamoActivo.get();
            throw new IllegalArgumentException(
                    "La ficha " + lector.getNroLector() + " ya tiene «" + libro.getTitulo()
                            + "» en préstamo (#" + prestamo.getIdPrestamo() + ", vence el "
                            + prestamo.getFechaVencimiento()
                            + "). Ese préstamo debe devolverse antes de reservar el libro; "
                            + "las reservas de otros lectores no bloquean esta operación.");
        }

        long reservasEnCurso = reservaRepository
                .countByLector_IdLectorAndEstadoIn(idLector, ESTADOS_EN_CURSO);
        if (reservasEnCurso >= maximasReservasPorLector) {
            throw new IllegalArgumentException(
                    "La ficha " + lector.getNroLector() + " alcanzó el máximo de "
                            + maximasReservasPorLector
                            + " reservas en curso. Cancela o retira una antes de reservar otra.");
        }

        // Si hay una copia libre, se aparta en el acto.
        Optional<Ejemplar> copiaLibre = ejemplarRepository
                .findFirstByLibro_IdLibroAndEstadoOrderByCodigoAsc(idLibro, "DISPONIBLE");

        String estado = "ACTIVA";
        if (copiaLibre.isPresent()) {
            copiaLibre.get().setEstado("RESERVADO");
            ejemplarRepository.save(copiaLibre.get());
            estado = "PRIORIZADA";
        }

        Reserva reserva = new Reserva();
        reserva.setLector(lector);
        reserva.setLibro(libro);
        reserva.setFechaReserva(LocalDate.now());
        reserva.setFechaLimiteRetiro(LocalDate.now().plusDays(plazoRetiroDias));
        reserva.setEstado(estado);

        Reserva guardada = reservaRepository.save(reserva);
        auditoriaService.registrar("RESERVA", guardada.getIdReserva(), "CREAR");
        return guardada;
    }

    /** El lector del token reserva sin enviar su propio id. */
    @Transactional
    public Reserva registrarParaActual(Long idLibro) {
        return registrar(sesionService.lectorActual().getIdLector(), idLibro);
    }

    @Transactional(readOnly = true)
    public List<Reserva> listar() {
        return listar(null, null);
    }

    /** Lista del personal, con filtros opcionales por estado y lector. */
    @Transactional(readOnly = true)
    public List<Reserva> listar(String estado, Long idLector) {
        String estadoNormalizado = (estado == null)
                ? null
                : estado.trim().toUpperCase(Locale.ROOT);

        return reservaRepository.findAll().stream()
                .filter(reserva -> estadoNormalizado == null || estadoNormalizado.isBlank()
                        || estadoNormalizado.equals(reserva.getEstado()))
                .filter(reserva -> idLector == null
                        || idLector.equals(reserva.getLector().getIdLector()))
                .toList();
    }

    @Transactional(readOnly = true)
    public List<Reserva> listarPorLector(Long idLector) {
        if (!lectorRepository.existsById(idLector)) {
            throw new IllegalArgumentException("Lector no encontrado con ID: " + idLector);
        }
        return reservaRepository.findByLector_IdLector(idLector);
    }

    @Transactional(readOnly = true)
    public List<Reserva> listarDelActual() {
        return listarPorLector(sesionService.lectorActual().getIdLector());
    }

    /**
     * Cancela una reserva propia del personal. Se admiten ACTIVA y PRIORIZADA:
     * una PRIORIZADA tiene una copia apartada y, al cancelarla, se libera (o se
     * le pasa a la siguiente reserva ACTIVA del mismo libro).
     */
    @Transactional
    public Reserva cancelar(Long idReserva) {

        Reserva reserva = reservaRepository.findById(idReserva)
                .orElseThrow(() ->
                        new IllegalArgumentException(
                                "Reserva no encontrada con ID: " + idReserva
                        )
                );

        if (!ESTADOS_EN_CURSO.contains(reserva.getEstado())) {
            throw new IllegalArgumentException(
                    "Solo se pueden cancelar reservas activas o priorizadas"
            );
        }

        boolean estabaPriorizada = "PRIORIZADA".equals(reserva.getEstado());
        Long idLibro = reserva.getLibro().getIdLibro();

        reserva.setEstado("CANCELADA");
        Reserva guardada = reservaRepository.save(reserva);

        if (estabaPriorizada) {
            liberarCopiaApartada(idLibro);
        }

        auditoriaService.registrar("RESERVA", idReserva, "CANCELAR");
        return guardada;
    }

    /**
     * El lector del token cancela SU reserva.
     * El id llega por la URL, asi que se comprueba la propiedad antes de tocar nada:
     * conocer el id de otra reserva no basta para cancelarla.
     */
    @Transactional
    public Reserva cancelarDelActual(Long idReserva) {

        Reserva reserva = reservaRepository.findById(idReserva)
                .orElseThrow(() ->
                        new IllegalArgumentException(
                                "Reserva no encontrada con ID: " + idReserva
                        )
                );

        Long idLectorActual = sesionService.lectorActual().getIdLector();

        if (!reserva.getLector().getIdLector().equals(idLectorActual)) {
            throw new ResponseStatusException(
                    HttpStatus.FORBIDDEN,
                    "La reserva no pertenece al lector conectado."
            );
        }

        return cancelar(idReserva);
    }

    /**
     * Marca VENCIDA las reservas cuyo plazo de retiro pasó. También las
     * PRIORIZADAS: antes se quedaban vivas para siempre y bloqueaban la copia.
     */
    @Transactional
    public List<Reserva> liberarReservasVencidas() {
        List<Reserva> reservasVencidas =
                reservaRepository.findByEstadoInAndFechaLimiteRetiroBefore(
                        ESTADOS_EN_CURSO,
                        LocalDate.now()
                );

        List<Long> librosConCopiaLiberada = new java.util.ArrayList<>();

        for (Reserva reserva : reservasVencidas) {
            if ("PRIORIZADA".equals(reserva.getEstado())) {
                librosConCopiaLiberada.add(reserva.getLibro().getIdLibro());
            }
            reserva.setEstado("VENCIDA");
        }

        List<Reserva> guardadas = reservaRepository.saveAll(reservasVencidas);

        for (Long idLibro : librosConCopiaLiberada) {
            liberarCopiaApartada(idLibro);
        }

        auditoriaService.registrar("RESERVA", 0L, "LIBERAR_VENCIDAS");
        return guardadas;
    }

    /**
     * Deja disponible una copia RESERVADO de un libro. Si hay otra reserva
     * ACTIVA vigente, la promociona a PRIORIZADA y la copia sigue apartada.
     *
     * Público porque {@link PrestamoService} lo usa cuando atiende una reserva
     * entregando una copia distinta a la que estaba apartada.
     */
    @Transactional
    public void liberarCopiaApartada(Long idLibro) {
        List<Ejemplar> copiasReservadas = ejemplarRepository
                .findByLibro_IdLibroAndEstadoOrderByCodigoAsc(idLibro, "RESERVADO");
        if (copiasReservadas.isEmpty()) {
            return;
        }

        Optional<Reserva> siguiente = reservaRepository
                .findFirstByLibro_IdLibroAndEstadoAndFechaLimiteRetiroGreaterThanEqualOrderByFechaReservaAsc(
                        idLibro, "ACTIVA", LocalDate.now());

        if (siguiente.isPresent()) {
            siguiente.get().setEstado("PRIORIZADA");
            reservaRepository.save(siguiente.get());
            auditoriaService.registrar(
                    "RESERVA", siguiente.get().getIdReserva(), "PRIORIZAR");
            return;
        }

        Ejemplar copia = copiasReservadas.get(0);
        copia.setEstado("DISPONIBLE");
        ejemplarRepository.save(copia);
    }
}
