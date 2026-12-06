import { Fragment, useCallback, useState } from 'react';
import { router, useFocusEffect } from 'expo-router';
import { ActivityIndicator, Alert, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Boton } from '../../components/Boton';
import { SeccionHistorial } from '../../components/HistorialPlegable';
import { ReturnButton } from '../../components/ReturnButton';
import { sesionApi, type PerfilDto } from '../../infra/http/sesionApi';
import { prestamosApi, type PrestamoDto } from '../../infra/http/prestamosApi';
import { reservasApi, type ReservaDto } from '../../infra/http/reservasApi';
import { sancionesApi, type SancionDto } from '../../infra/http/sancionesApi';
import {
    solicitudesRenovacionApi,
    type SolicitudRenovacionDto,
} from '../../infra/http/solicitudesRenovacionApi';
import { PALETTE } from '../../theme/palette';
import { historialReciente, separarHistorial } from '../../utils/historial';

/**
 * Ruta /remoto/sesion : "Mi sesión" con el perfil del token y sus movimientos.
 *
 *   GET /api/auth/me            -> quién soy y qué rol tiene el token
 *   GET /api/prestamos/mios     -> mis préstamos (el id sale del token, no del móvil)
 *   GET /api/reservas/mias      -> mis reservas
 *   GET /api/sanciones/mias     -> mis sanciones
 *
 * Si el usuario no tiene ficha de lector (un bibliotecario), esos tres endpoints
 * responden 400 y la pantalla lo explica en vez de mostrar un error genérico.
 */
export default function MiSesion() {
    const [perfil, setPerfil] = useState<PerfilDto | null>(null);
    const [prestamos, setPrestamos] = useState<PrestamoDto[]>([]);
    const [reservas, setReservas] = useState<ReservaDto[]>([]);
    const [sanciones, setSanciones] = useState<SancionDto[]>([]);
    const [solicitudes, setSolicitudes] = useState<SolicitudRenovacionDto[]>([]);
    const [error, setError] = useState('');
    const [errorMovimientos, setErrorMovimientos] = useState('');
    const [cargando, setCargando] = useState(true);
    const [ocupadoId, setOcupadoId] = useState<string | null>(null);

    const cargar = useCallback(async () => {
        setCargando(true);
        setError('');
        setErrorMovimientos('');

        const [perfilRes, prestamosRes, reservasRes, sancionesRes, solicitudesRes] =
            await Promise.allSettled([
                sesionApi.perfil(),
                prestamosApi.mios(),
                reservasApi.mias(),
                sancionesApi.mias(),
                solicitudesRenovacionApi.mias(),
            ]);

        if (perfilRes.status === 'rejected') {
            setError(perfilRes.reason instanceof Error ? perfilRes.reason.message : 'Error inesperado');
            setCargando(false);
            return;
        }

        setPerfil(perfilRes.value);

        if (perfilRes.value.idLector === null) {
            // Bibliotecario o administrador: no tiene ficha de lector.
            setPrestamos([]);
            setReservas([]);
            setSanciones([]);
            setSolicitudes([]);
        } else {
            const fallos: string[] = [];
            if (prestamosRes.status === 'fulfilled') setPrestamos(prestamosRes.value);
            else fallos.push('préstamos');
            if (reservasRes.status === 'fulfilled') setReservas(reservasRes.value);
            else fallos.push('reservas');
            if (sancionesRes.status === 'fulfilled') setSanciones(sancionesRes.value);
            else fallos.push('sanciones');
            if (solicitudesRes.status === 'fulfilled') setSolicitudes(solicitudesRes.value);
            else fallos.push('solicitudes de renovación');
            if (fallos.length > 0) {
                setErrorMovimientos(`No se pudieron cargar: ${fallos.join(', ')}.`);
            }
        }

        setCargando(false);
    }, []);

    useFocusEffect(useCallback(() => { void cargar(); }, [cargar]));

    async function solicitarRenovacion(id: number) {
        setOcupadoId(`solicitar-${id}`);
        try {
            await solicitudesRenovacionApi.solicitar(id);
            Alert.alert(
                'Solicitud enviada',
                'El personal revisará la renovación. Cuando la apruebe, la fecha de vencimiento se extenderá.',
            );
            await cargar();
        } catch (e) {
            Alert.alert('No se pudo solicitar', e instanceof Error ? e.message : 'Error inesperado');
        } finally {
            setOcupadoId(null);
        }
    }

    function solicitudPendiente(idPrestamo: number) {
        return solicitudes.find(
            solicitud => solicitud.idPrestamo === idPrestamo && solicitud.estado === 'PENDIENTE',
        ) ?? null;
    }

    function ultimaSolicitud(idPrestamo: number) {
        // El backend devuelve las solicitudes de la más reciente a la más antigua.
        return solicitudes.find(solicitud => solicitud.idPrestamo === idPrestamo) ?? null;
    }

    async function cancelarReserva(id: number) {
        setOcupadoId(`reserva-${id}`);
        try {
            await reservasApi.cancelarMia(id);
            Alert.alert('Reserva cancelada', 'La reserva ya no está activa.');
            await cargar();
        } catch (e) {
            Alert.alert('No se pudo cancelar', e instanceof Error ? e.message : 'Error inesperado');
        } finally {
            setOcupadoId(null);
        }
    }

    function confirmarCancelarReserva(titulo: string, id: number) {
        Alert.alert(
            'Cancelar reserva',
            `¿Cancelar tu reserva de "${titulo}"?`,
            [
                { text: 'No', style: 'cancel' },
                { text: 'Cancelar reserva', style: 'destructive', onPress: () => void cancelarReserva(id) },
            ],
        );
    }

    const {
        enCurso: prestamosActivos,
        historial: prestamosCerrados,
    } = separarHistorial(prestamos, prestamo => prestamo.estado === 'ACTIVO');
    const prestamosHistorial = historialReciente(prestamosCerrados, prestamo => prestamo.id);

    const {
        enCurso: reservasEnCurso,
        historial: reservasCerradas,
    } = separarHistorial(
        reservas,
        reserva => reserva.estado === 'ACTIVA' || reserva.estado === 'PRIORIZADA',
    );
    const reservasHistorial = historialReciente(reservasCerradas, reserva => reserva.id);

    const {
        enCurso: sancionesActivas,
        historial: sancionesCerradas,
    } = separarHistorial(sanciones, sancion => sancion.estado === 'ACTIVA');
    const sancionesHistorial = historialReciente(sancionesCerradas, sancion => sancion.id);

    function contar(cantidad: number, singular: string, plural: string) {
        return `${cantidad} ${cantidad === 1 ? singular : plural}`;
    }

    function tarjetaPrestamo(prestamo: PrestamoDto) {
        return <View style={styles.item}>
            <Text style={styles.itemTitulo}>{prestamo.tituloLibro}</Text>
            <Text style={styles.itemDato}>
                {prestamo.codigoEjemplar} · {prestamo.estado}
            </Text>
            <Text style={styles.itemDato}>
                Prestado: {prestamo.fechaPrestamo} · Vence: {prestamo.fechaVencimiento}
                {prestamo.fechaDevolucion ? ` · Devuelto: ${prestamo.fechaDevolucion}` : ''}
            </Text>
            {prestamo.estado === 'ACTIVO' && (() => {
                const pendiente = solicitudPendiente(prestamo.id);
                const ultima = ultimaSolicitud(prestamo.id);
                if (pendiente) {
                    return <View style={styles.solicitudCaja}>
                        <Text style={styles.solicitudTitulo}>Renovación solicitada</Text>
                        <Text style={styles.itemDato}>
                            Enviada el {pendiente.fechaSolicitud}. El personal debe aprobarla.
                        </Text>
                    </View>;
                }
                return <>
                    {ultima?.estado === 'RECHAZADA' && <Text style={styles.rechazo}>
                        Última solicitud rechazada
                        {ultima.motivoRechazo ? `: ${ultima.motivoRechazo}` : '.'}
                    </Text>}
                    <Boton
                        titulo="Solicitar renovación"
                        variante="suave"
                        cargando={ocupadoId === `solicitar-${prestamo.id}`}
                        textoCargando="Enviando…"
                        onPress={() => void solicitarRenovacion(prestamo.id)}
                        estilo={styles.accion}
                    />
                    <Text style={styles.notaDevolucion}>
                        Cuando entregues el ejemplar, el personal registrará la devolución.
                        No hay que hacer nada desde la app.
                    </Text>
                </>;
            })()}
        </View>;
    }

    function tarjetaReserva(reserva: ReservaDto) {
        return <View style={styles.item}>
            <Text style={styles.itemTitulo}>{reserva.tituloLibro}</Text>
            <Text style={styles.itemDato}>
                {reserva.estado} · reservada {reserva.fechaReserva}
            </Text>
            <Text style={styles.itemDato}>
                Retirar antes del {reserva.fechaLimiteRetiro}
            </Text>
            {reserva.estado === 'PRIORIZADA' && <Text style={styles.itemDato}>
                Ya hay un ejemplar apartado para ti: retíralo en la biblioteca.
            </Text>}
            {(reserva.estado === 'ACTIVA' || reserva.estado === 'PRIORIZADA') && <Boton
                titulo="Cancelar reserva"
                variante="peligro"
                cargando={ocupadoId === `reserva-${reserva.id}`}
                textoCargando="Cancelando…"
                onPress={() => confirmarCancelarReserva(reserva.tituloLibro, reserva.id)}
                estilo={styles.accion}
            />}
        </View>;
    }

    function tarjetaSancion(sancion: SancionDto) {
        return <View style={styles.item}>
            <Text style={styles.itemTitulo}>{sancion.motivo}</Text>
            <Text style={styles.itemDato}>
                {sancion.estado} · {sancion.fechaInicio} → {sancion.fechaFinal ?? 'sin fecha de fin'}
            </Text>
            <Text style={sancion.monto > 0 ? styles.multax : styles.itemDato}>
                {sancion.monto > 0
                    ? `Multa: $ ${sancion.monto.toFixed(2)}`
                    : 'Sin multa (solo bloqueo de préstamos)'}
            </Text>
        </View>;
    }

    return <ScrollView contentContainerStyle={styles.contenido}>
        <ReturnButton destinoSiNoHayHistorial="/remoto" />
        <Text style={styles.titulo}>Mi sesión</Text>
        <Text style={styles.ayuda}>
            Estos datos salen del token: la app no envía tu id, el backend lo saca
            de la firma.
        </Text>

        {cargando && <ActivityIndicator size="large" color={PALETTE.acento} style={styles.cargando} />}
        {!!error && <Text accessibilityRole="alert" style={styles.error}>{error}</Text>}

        {perfil && <>
            <View style={styles.tarjeta}>
                <Text style={styles.nombre}>{perfil.nombreCompleto}</Text>
                <Text style={styles.usuario}>@{perfil.username}</Text>
                <View style={styles.fila}>
                    <Text style={styles.clave}>Rol</Text>
                    <Text style={styles.valor}>{perfil.rol}</Text>
                </View>
                <View style={styles.fila}>
                    <Text style={styles.clave}>Estado</Text>
                    <Text style={styles.valor}>{perfil.estado}</Text>
                </View>
                <View style={styles.fila}>
                    <Text style={styles.clave}>Ficha de lector</Text>
                    <Text style={styles.valor}>
                        {perfil.idLector !== null
                            ? `${perfil.nroLector} (#${perfil.idLector})`
                            : perfil.rol === 'LECTOR'
                                ? 'Falta crearla'
                                : 'No tiene (solo bibliotecario/admin)'}
                    </Text>
                </View>
                <View style={styles.fila}>
                    <Text style={styles.clave}>ID de usuario</Text>
                    <Text style={styles.valor}>#{perfil.idUsuario}</Text>
                </View>
            </View>

            <Boton
                titulo="Editar mi cuenta y contraseña"
                variante="suave"
                onPress={() => router.push('/remoto/mi-cuenta')}
                estilo={styles.botonCuenta}
            />

            {perfil.idLector === null
                ? <View style={styles.avisoCaja}>
                    <Text style={styles.avisoTitulo}>
                        {perfil.rol === 'LECTOR'
                            ? 'Falta tu ficha de lector'
                            : 'Sin movimientos propios'}
                    </Text>
                    <Text style={styles.avisoTexto}>
                        {perfil.rol === 'LECTOR'
                            ? 'Tu cuenta tiene rol LECTOR pero todavía no tiene ficha de lector, y las reservas y los préstamos se registran sobre esa ficha, no sobre la cuenta con la que inicias sesión. Pide a la biblioteca que la cree (número de lector y contacto) para poder reservar y pedir prestado.'
                            : 'Tu usuario gestiona la biblioteca, no pide préstamos. Para ver préstamos, reservas y sanciones, inicia sesión con un usuario que tenga ficha de lector.'}
                    </Text>
                </View>
                : <>
                    {!!errorMovimientos && (
                        <Text accessibilityRole="alert" style={styles.error}>{errorMovimientos}</Text>
                    )}

                    {sancionesActivas.length > 0 && <View style={styles.avisoCaja}>
                        <Text style={styles.avisoTitulo}>Tienes {sancionesActivas.length} sanción(es) activa(s)</Text>
                        <Text style={styles.avisoTexto}>
                            Mientras una sanción esté ACTIVA no puedes tomar préstamos.
                            Un bibliotecario puede finalizarla.
                        </Text>
                    </View>}

                    <Text style={styles.seccion}>Mis préstamos</Text>
                    <Text style={styles.resumen}>
                        {contar(prestamosActivos.length, 'activo', 'activos')}
                        {prestamosHistorial.length > 0
                            ? ` · ${prestamosHistorial.length} en historial`
                            : ''}
                    </Text>
                    {prestamosActivos.length === 0
                        ? <Text style={styles.vacio}>Sin préstamos activos.</Text>
                        : prestamosActivos.map(prestamo =>
                            <Fragment key={prestamo.id}>{tarjetaPrestamo(prestamo)}</Fragment>)}

                    <SeccionHistorial
                        titulo="Historial de préstamos"
                        elementos={prestamosHistorial}
                        clave={prestamo => prestamo.id}
                        render={tarjetaPrestamo}
                        textoVacio="Sin préstamos devueltos."
                    />

                    <Text style={styles.seccion}>Mis reservas</Text>
                    <Text style={styles.resumen}>
                        {reservasEnCurso.length} en curso
                        {reservasHistorial.length > 0
                            ? ` · ${reservasHistorial.length} en historial`
                            : ''}
                    </Text>
                    {reservasEnCurso.length === 0
                        ? <Text style={styles.vacio}>Sin reservas en curso.</Text>
                        : reservasEnCurso.map(reserva =>
                            <Fragment key={reserva.id}>{tarjetaReserva(reserva)}</Fragment>)}

                    <SeccionHistorial
                        titulo="Historial de reservas"
                        elementos={reservasHistorial}
                        clave={reserva => reserva.id}
                        render={tarjetaReserva}
                        textoVacio="Sin reservas cerradas."
                    />

                    <Text style={styles.seccion}>Mis sanciones</Text>
                    <Text style={styles.resumen}>
                        {contar(sancionesActivas.length, 'activa', 'activas')}
                        {sancionesHistorial.length > 0
                            ? ` · ${sancionesHistorial.length} cumplidas`
                            : ''}
                    </Text>
                    {sancionesActivas.length === 0
                        ? <Text style={styles.vacio}>Sin sanciones activas.</Text>
                        : sancionesActivas.map(sancion =>
                            <Fragment key={sancion.id}>{tarjetaSancion(sancion)}</Fragment>)}

                    <SeccionHistorial
                        titulo="Historial de sanciones"
                        elementos={sancionesHistorial}
                        clave={sancion => sancion.id}
                        render={tarjetaSancion}
                        textoVacio="Sin sanciones cumplidas."
                    />
                </>}
        </>}
    </ScrollView>;
}

const styles = StyleSheet.create({
    contenido: { padding: 18, paddingBottom: 55 },
    titulo: { fontSize: 23, fontWeight: '800', color: PALETTE.principal },
    ayuda: { color: PALETTE.secundario, lineHeight: 21, marginTop: 10 },
    cargando: { marginTop: 24 },
    error: { color: PALETTE.error, marginVertical: 10 },
    tarjeta: {
        backgroundColor: PALETTE.superficie,
        borderWidth: 1,
        borderColor: PALETTE.borde,
        borderRadius: 12,
        padding: 16,
        marginTop: 16,
    },
    nombre: { fontSize: 19, fontWeight: '800', color: PALETTE.principal },
    usuario: { color: PALETTE.acento, fontWeight: '700', marginTop: 2, marginBottom: 10 },
    fila: { flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 5, gap: 12 },
    clave: { color: PALETTE.secundario },
    valor: { color: PALETTE.principal, fontWeight: '700', flexShrink: 1, textAlign: 'right' },
    avisoCaja: {
        marginTop: 16,
        padding: 14,
        borderRadius: 12,
        backgroundColor: PALETTE.inactivoClaro,
        borderWidth: 1,
        borderColor: PALETTE.inactivo,
    },
    avisoTitulo: { fontWeight: '800', color: PALETTE.inactivo },
    avisoTexto: { color: PALETTE.inactivo, marginTop: 6, lineHeight: 20 },
    seccion: { marginTop: 22, marginBottom: 6, fontWeight: '800', color: PALETTE.principal, fontSize: 16 },
    resumen: { color: PALETTE.secundario, fontSize: 12, marginBottom: 4 },
    vacio: { color: PALETTE.secundario },
    item: {
        backgroundColor: PALETTE.superficie,
        borderWidth: 1,
        borderColor: PALETTE.borde,
        borderRadius: 10,
        padding: 13,
        marginTop: 7,
    },
    itemTitulo: { fontWeight: '800', color: PALETTE.principal },
    itemDato: { color: PALETTE.secundario, fontSize: 12, marginTop: 4 },
    // El aspecto de los botones lo aporta <Boton>; aquí solo la separación.
    accion: { marginTop: 10 },
    botonCuenta: { marginTop: 16 },
    solicitudCaja: {
        marginTop: 10,
        padding: 12,
        borderRadius: 10,
        backgroundColor: PALETTE.acentoClaro,
        borderWidth: 1,
        borderColor: PALETTE.acento,
    },
    solicitudTitulo: { color: PALETTE.acento, fontWeight: '800' },
    rechazo: { color: PALETTE.error, marginTop: 8, fontSize: 12 },
    notaDevolucion: { color: PALETTE.secundario, marginTop: 10, fontSize: 12, lineHeight: 18 },
    multax: { color: PALETTE.error, fontSize: 12, marginTop: 4, fontWeight: '800' },
});
