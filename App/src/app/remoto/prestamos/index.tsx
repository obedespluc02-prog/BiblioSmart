import { useCallback, useState } from 'react';
import { Link, useFocusEffect } from 'expo-router';
import {
    ActivityIndicator,
    Alert,
    FlatList,
    Modal,
    Pressable,
    StyleSheet,
    Text,
    TextInput,
    View,
} from 'react-native';
import { EstadoLista } from '../../../components/EstadoLista';
import { PieDeLista } from '../../../components/PieDeLista';
import { ReturnButton } from '../../../components/ReturnButton';
import { useListaPaginada } from '../../../hooks/useListaPaginada';
import { useTextoDebounced } from '../../../hooks/useTextoDebounced';
import {
    prestamosApi,
    type EstadoPrestamo,
    type PrestamoDto,
    type PrestamoEnMoraDto,
    type RenovacionDto,
} from '../../../infra/http/prestamosApi';
import {
    solicitudesRenovacionApi,
    type SolicitudRenovacionDto,
} from '../../../infra/http/solicitudesRenovacionApi';
import { historialReciente } from '../../../utils/historial';
import { PALETTE } from '../../../theme/palette';

const TAMANO = 20;

/**
 * Ruta /remoto/prestamos : circulación REAL contra Spring + PostgreSQL.
 *
 *   GET  /api/prestamos        -> préstamos paginados (personal)
 *   GET  /api/prestamos/mora   -> vencidos con días de mora
 *   POST /api/prestamos/{id}/devolver -> devuelve; si hay mora crea la sanción
 *   POST /api/prestamos/{id}/renovar  -> extiende la fecha de vencimiento
 *
 * Bloque 12: la tabla principal se pagina y se refresca deslizando. La mora y
 * las solicitudes pendientes son conjuntos pequeños y se cargan completos.
 */
export default function PrestamosRemotos() {
    const [mora, setMora] = useState<PrestamoEnMoraDto[]>([]);
    const [solicitudes, setSolicitudes] = useState<SolicitudRenovacionDto[]>([]);
    const [ocupadoSolicitudId, setOcupadoSolicitudId] = useState<number | null>(null);
    const [cargandoExtras, setCargandoExtras] = useState(true);
    const [errorExtras, setErrorExtras] = useState('');
    const [ocupadoId, setOcupadoId] = useState<number | null>(null);
    const [abierto, setAbierto] = useState<number | null>(null);
    const [renovaciones, setRenovaciones] = useState<Record<number, RenovacionDto[]>>({});
    const [cargandoRenovacion, setCargandoRenovacion] = useState<number | null>(null);
    const [errorRenovacion, setErrorRenovacion] = useState('');
    const [filtroEstado, setFiltroEstado] = useState<EstadoPrestamo | ''>('');
    const [consulta, setConsulta] = useState('');
    const texto = useTextoDebounced(consulta.trim());
    const [rechazando, setRechazando] = useState<SolicitudRenovacionDto | null>(null);
    const [motivoRechazo, setMotivoRechazo] = useState('');

    const cargarPagina = useCallback(
        (page: number, size: number) => prestamosApi.listarPagina(page, size, {
            estado: filtroEstado,
            texto,
        }),
        [filtroEstado, texto],
    );

    const lista = useListaPaginada<PrestamoDto>(
        cargarPagina,
        { tamano: TAMANO, clave: `${filtroEstado}|${texto}` },
    );

    const cargarExtras = useCallback(async () => {
        setCargandoExtras(true);
        setErrorExtras('');
        try {
            const [vencidos, pendientes] = await Promise.all([
                prestamosApi.enMora(),
                solicitudesRenovacionApi.listar('PENDIENTE'),
            ]);
            setMora(vencidos);
            // Lo más reciente arriba: la solicitud que acaba de llegar debe verse
            // primero, no al final de la sección.
            setSolicitudes(historialReciente(pendientes, solicitud => solicitud.id));
        } catch (e) {
            setErrorExtras(e instanceof Error ? e.message : 'Error inesperado');
        } finally {
            setCargandoExtras(false);
        }
    }, []);

    useFocusEffect(useCallback(() => { void cargarExtras(); }, [cargarExtras]));

    const refrescarTodo = useCallback(async () => {
        await Promise.all([lista.recargar(), cargarExtras()]);
    }, [lista, cargarExtras]);

    const cargarRenovaciones = useCallback(async (id: number) => {
        setCargandoRenovacion(id);
        setErrorRenovacion('');
        try {
            const historial = await prestamosApi.renovaciones(id);
            // Más reciente primero, sin mutar la respuesta del servidor.
            setRenovaciones(actual => ({
                ...actual,
                [id]: historialReciente(historial, renovacion => renovacion.id),
            }));
        } catch (e) {
            setErrorRenovacion(e instanceof Error ? e.message : 'Error inesperado');
        } finally {
            setCargandoRenovacion(null);
        }
    }, []);

    function alternarRenovaciones(id: number) {
        if (abierto === id) {
            setAbierto(null);
            return;
        }
        setAbierto(id);
        if (!renovaciones[id]) void cargarRenovaciones(id);
    }

    async function devolver(prestamo: PrestamoDto) {
        setOcupadoId(prestamo.id);
        try {
            await prestamosApi.devolver(prestamo.id);
            Alert.alert(
                'Préstamo devuelto',
                mora.some(m => m.idPrestamo === prestamo.id)
                    ? 'Se registró la devolución con mora y el backend creó la sanción automática.'
                    : 'El ejemplar vuelve a estar DISPONIBLE.',
            );
            await refrescarTodo();
        } catch (e) {
            Alert.alert('No se pudo devolver', e instanceof Error ? e.message : 'Error inesperado');
        } finally {
            setOcupadoId(null);
        }
    }

    function confirmarDevolver(prestamo: PrestamoDto) {
        Alert.alert(
            'Registrar devolución',
            `¿Devolver "${prestamo.tituloLibro}" (${prestamo.codigoEjemplar})? Si está vencido, la sanción se crea sola.`,
            [
                { text: 'Cancelar', style: 'cancel' },
                { text: 'Devolver', onPress: () => void devolver(prestamo) },
            ],
        );
    }

    async function aprobarSolicitud(solicitud: SolicitudRenovacionDto) {
        setOcupadoSolicitudId(solicitud.id);
        try {
            const resuelta = await solicitudesRenovacionApi.aprobar(solicitud.id);
            Alert.alert(
                'Renovación aprobada',
                `El préstamo de ${resuelta.nroLector} vence ahora el ${resuelta.fechaVencimientoPrestamo}.`,
            );
            await refrescarTodo();
        } catch (e) {
            Alert.alert('No se pudo aprobar', e instanceof Error ? e.message : 'Error inesperado');
        } finally {
            setOcupadoSolicitudId(null);
        }
    }

    async function ejecutarRechazo(solicitud: SolicitudRenovacionDto, motivo: string) {
        setOcupadoSolicitudId(solicitud.id);
        try {
            await solicitudesRenovacionApi.rechazar(solicitud.id, motivo);
            Alert.alert('Solicitud rechazada', 'El lector verá el motivo en «Mi sesión».');
            setRechazando(null);
            setMotivoRechazo('');
            await refrescarTodo();
        } catch (e) {
            Alert.alert('No se pudo rechazar', e instanceof Error ? e.message : 'Error inesperado');
        } finally {
            setOcupadoSolicitudId(null);
        }
    }

    function confirmarRechazo(solicitud: SolicitudRenovacionDto) {
        setRechazando(solicitud);
        setMotivoRechazo('');
    }

    async function renovar(prestamo: PrestamoDto) {
        setOcupadoId(prestamo.id);
        try {
            const renovacion = await prestamosApi.renovar(prestamo.id);
            Alert.alert(
                'Préstamo renovado',
                `Nueva fecha de vencimiento: ${renovacion.nuevaFechaVencimiento}`,
            );
            if (abierto === prestamo.id) void cargarRenovaciones(prestamo.id);
            else setRenovaciones(actual => {
                const copia = { ...actual };
                delete copia[prestamo.id];
                return copia;
            });
            await refrescarTodo();
        } catch (e) {
            Alert.alert('No se pudo renovar', e instanceof Error ? e.message : 'Error inesperado');
        } finally {
            setOcupadoId(null);
        }
    }

    return <>
    <FlatList
        contentContainerStyle={styles.contenido}
        data={lista.items}
        keyExtractor={item => String(item.id)}
        refreshing={lista.refrescando}
        onRefresh={() => void refrescarTodo()}
        ListHeaderComponent={<View>
            <ReturnButton destinoSiNoHayHistorial="/remoto" />
            <Text style={styles.titulo}>Préstamos</Text>
            <Text style={styles.ayuda}>
                Un préstamo necesita un lector con ficha y un ejemplar DISPONIBLE. Al
                devolver con retraso, el backend registra la sanción automáticamente.
            </Text>

            <Link href="/remoto/prestamos/nuevo" asChild>
                <Pressable style={styles.boton} accessibilityRole="link">
                    <Text style={styles.blanco}>+ Registrar préstamo</Text>
                </Pressable>
            </Link>

            <Pressable
                accessibilityRole="button"
                onPress={() => void refrescarTodo()}
                style={styles.secundario}
            >
                <Text style={styles.recargar}>Recargar ↻</Text>
            </Pressable>

            <Text style={styles.etiqueta}>FILTRAR EN EL SERVIDOR</Text>
            <View style={styles.filtros}>
                {(['', 'ACTIVO', 'DEVUELTO'] as const).map(valor => {
                    const elegido = filtroEstado === valor;
                    return <Pressable
                        key={valor || 'TODOS'}
                        accessibilityRole="radio"
                        accessibilityState={{ selected: elegido }}
                        onPress={() => setFiltroEstado(valor)}
                        style={[styles.chip, elegido && styles.chipElegido]}
                    >
                        <Text style={[styles.chipTexto, elegido && styles.chipTextoElegido]}>
                            {valor || 'Todos'}
                        </Text>
                    </Pressable>;
                })}
            </View>
            <TextInput
                accessibilityLabel="Filtrar préstamos por lector, ejemplar o título"
                placeholder="Lector, código de ejemplar o título"
                placeholderTextColor={PALETTE.secundario}
                value={consulta}
                onChangeText={setConsulta}
                autoCapitalize="none"
                autoCorrect={false}
                style={styles.entrada}
            />

            {cargandoExtras && <ActivityIndicator />}
            {!!errorExtras && (
                <Text accessibilityRole="alert" style={styles.error}>{errorExtras}</Text>
            )}

            {mora.length > 0 && <View style={styles.moraCaja}>
                <Text style={styles.moraTitulo}>En mora ({mora.length})</Text>
                {mora.map(item => <Text key={item.idPrestamo} style={styles.moraTexto}>
                    · {item.tituloLibro} · {item.nroLector} · {item.diasMora} día(s)
                </Text>)}
            </View>}

            {solicitudes.length > 0 && <View style={styles.solicitudCaja}>
                <Text style={styles.solicitudTitulo}>
                    Solicitudes de renovación ({solicitudes.length})
                </Text>
                {solicitudes.map(solicitud => <View key={solicitud.id} style={styles.solicitudItem}>
                    <Text style={styles.solicitudNombre}>{solicitud.tituloLibro}</Text>
                    <Text style={styles.dato}>
                        {solicitud.nroLector} · vence {solicitud.fechaVencimientoPrestamo} ·
                        solicitada {solicitud.fechaSolicitud}
                    </Text>
                    <View style={styles.acciones}>
                        <Pressable
                            accessibilityRole="button"
                            disabled={ocupadoSolicitudId === solicitud.id}
                            onPress={() => void aprobarSolicitud(solicitud)}
                            style={[
                                styles.accion,
                                styles.accionPrincipal,
                                ocupadoSolicitudId === solicitud.id && styles.deshabilitado,
                            ]}
                        >
                            <Text style={styles.accionBlanco}>
                                {ocupadoSolicitudId === solicitud.id ? '…' : 'Aprobar'}
                            </Text>
                        </Pressable>
                        <Pressable
                            accessibilityRole="button"
                            disabled={ocupadoSolicitudId === solicitud.id}
                            onPress={() => confirmarRechazo(solicitud)}
                            style={[
                                styles.accion,
                                styles.accionPeligro,
                                ocupadoSolicitudId === solicitud.id && styles.deshabilitado,
                            ]}
                        >
                            <Text style={styles.accionBlanco}>Rechazar</Text>
                        </Pressable>
                    </View>
                </View>)}
            </View>}

            <Text style={styles.seccion}>Préstamos registrados</Text>

            <EstadoLista
                cargando={lista.cargando}
                error={lista.error}
                hayDatos={lista.items.length > 0}
                onReintentar={() => void refrescarTodo()}
                vacio={filtroEstado || texto
                    ? 'Ningún préstamo coincide con el filtro. Prueba con otro estado o texto.'
                    : 'No hay préstamos registrados. Crea la ficha de un lector, un ejemplar DISPONIBLE y registra el préstamo.'}
            />
        </View>}
        renderItem={({ item }) => {
            const tieneSolicitudPendiente = solicitudes.some(
                solicitud => solicitud.idPrestamo === item.id,
            );
            return <View style={styles.tarjeta}>
            <Text style={styles.nombre}>{item.tituloLibro}</Text>
            <Text style={styles.dato}>
                {item.codigoEjemplar} · lector {item.nroLector} · {item.estado}
            </Text>
            <Text style={styles.dato}>
                Prestado: {item.fechaPrestamo} · Vence: {item.fechaVencimiento}
                {item.fechaDevolucion ? ` · Devuelto: ${item.fechaDevolucion}` : ''}
            </Text>
            {item.estado === 'ACTIVO' && <View style={styles.acciones}>
                <Pressable
                    accessibilityRole="button"
                    disabled={ocupadoId === item.id}
                    onPress={() => confirmarDevolver(item)}
                    style={[styles.accion, styles.accionPrincipal, ocupadoId === item.id && styles.deshabilitado]}
                >
                    <Text style={styles.accionBlanco}>
                        {ocupadoId === item.id ? '…' : 'Devolver'}
                    </Text>
                </Pressable>
                <Pressable
                    accessibilityRole="button"
                    disabled={ocupadoId === item.id || tieneSolicitudPendiente}
                    onPress={() => void renovar(item)}
                    style={[
                        styles.accion,
                        styles.accionSuave,
                        (ocupadoId === item.id || tieneSolicitudPendiente) && styles.deshabilitado,
                    ]}
                >
                    <Text style={styles.accionTexto}>
                        {tieneSolicitudPendiente ? 'Solicitud pendiente' : 'Renovar'}
                    </Text>
                </Pressable>
            </View>}
            {tieneSolicitudPendiente && item.estado === 'ACTIVO' && <Text style={styles.dato}>
                Hay una solicitud de renovación pendiente: apruébala en la sección superior.
            </Text>}

            <Pressable
                accessibilityRole="button"
                onPress={() => alternarRenovaciones(item.id)}
                style={styles.renovacionesBoton}
            >
                <Text style={styles.renovacionesTexto}>
                    {abierto === item.id ? 'Ocultar renovaciones' : 'Ver renovaciones'}
                </Text>
            </Pressable>
            {abierto === item.id && <View style={styles.renovacionesCaja}>
                {cargandoRenovacion === item.id && <ActivityIndicator />}
                {!!errorRenovacion && (
                    <Text accessibilityRole="alert" style={styles.error}>{errorRenovacion}</Text>
                )}
                {renovaciones[item.id] && renovaciones[item.id].length === 0 && (
                    <Text style={styles.dato}>Sin renovaciones: conserva la fecha original.</Text>
                )}
                {renovaciones[item.id]?.map(renovacion => (
                    <Text key={renovacion.id} style={styles.dato}>
                        Renovado el {renovacion.fechaRenovacion} → vence {renovacion.nuevaFechaVencimiento}
                    </Text>
                ))}
            </View>}
        </View>;
        }}
        ListFooterComponent={<PieDeLista
            cargados={lista.items.length}
            total={lista.total}
            tamano={TAMANO}
            cargandoMas={lista.cargandoMas}
            onCargarMas={() => void lista.cargarMas()}
        />}
    />

    <Modal
        visible={rechazando !== null}
        transparent
        animationType="fade"
        onRequestClose={() => setRechazando(null)}
    >
        <View style={styles.fondoModal}>
            <View style={styles.modal}>
                <Text style={styles.modalTitulo}>Rechazar renovación</Text>
                <Text style={styles.modalDato}>
                    {rechazando ? `${rechazando.nroLector} · ${rechazando.tituloLibro}` : ''}
                </Text>
                <Text style={styles.etiqueta}>MOTIVO VISIBLE PARA EL LECTOR</Text>
                <TextInput
                    accessibilityLabel="Motivo del rechazo"
                    placeholder="Ej.: otro lector lo tiene reservado"
                    placeholderTextColor={PALETTE.secundario}
                    value={motivoRechazo}
                    onChangeText={setMotivoRechazo}
                    multiline
                    maxLength={250}
                    style={[styles.entrada, styles.areaModal]}
                />
                <View style={styles.acciones}>
                    <Pressable
                        accessibilityRole="button"
                        onPress={() => setRechazando(null)}
                        style={[styles.accion, styles.accionSuave]}
                    >
                        <Text style={styles.accionTexto}>Cancelar</Text>
                    </Pressable>
                    <Pressable
                        accessibilityRole="button"
                        disabled={
                            motivoRechazo.trim().length < 5
                            || (rechazando !== null && ocupadoSolicitudId === rechazando.id)
                        }
                        onPress={() => {
                            if (rechazando) void ejecutarRechazo(rechazando, motivoRechazo.trim());
                        }}
                        style={[
                            styles.accion,
                            styles.accionPeligro,
                            (motivoRechazo.trim().length < 5
                                || (rechazando !== null && ocupadoSolicitudId === rechazando.id))
                                && styles.deshabilitado,
                        ]}
                    >
                        <Text style={styles.accionBlanco}>
                            {rechazando !== null && ocupadoSolicitudId === rechazando.id
                                ? 'Rechazando…'
                                : 'Rechazar'}
                        </Text>
                    </Pressable>
                </View>
                <Text style={styles.modalAyuda}>
                    Escribe al menos 5 caracteres. El lector verá el motivo en «Mi sesión».
                </Text>
            </View>
        </View>
    </Modal>
    </>;
}

const styles = StyleSheet.create({
    contenido: { padding: 18, paddingBottom: 45 },
    titulo: { fontSize: 23, fontWeight: '800', color: PALETTE.principal },
    ayuda: { color: PALETTE.secundario, lineHeight: 21, marginTop: 10 },
    boton: { backgroundColor: PALETTE.acento, borderRadius: 12, padding: 15, marginTop: 15 },
    blanco: { color: PALETTE.superficie, fontWeight: '800', textAlign: 'center' },
    secundario: { marginVertical: 12, alignSelf: 'flex-start', paddingVertical: 4 },
    recargar: { color: PALETTE.acento, fontWeight: '800' },
    error: { color: PALETTE.error, marginVertical: 10 },
    moraCaja: {
        backgroundColor: PALETTE.error,
        borderRadius: 12,
        padding: 13,
        marginBottom: 6,
    },
    moraTitulo: { color: PALETTE.superficie, fontWeight: '800' },
    moraTexto: { color: PALETTE.superficie, fontSize: 12, marginTop: 4 },
    solicitudCaja: {
        backgroundColor: PALETTE.acentoClaro,
        borderRadius: 12,
        padding: 13,
        marginBottom: 6,
        borderWidth: 1,
        borderColor: PALETTE.acento,
    },
    solicitudTitulo: { color: PALETTE.acento, fontWeight: '800' },
    solicitudItem: {
        marginTop: 10,
        paddingTop: 10,
        borderTopWidth: 1,
        borderTopColor: PALETTE.borde,
    },
    solicitudNombre: { color: PALETTE.principal, fontWeight: '800' },
    seccion: { marginTop: 18, marginBottom: 6, fontWeight: '800', color: PALETTE.principal, fontSize: 16 },
    tarjeta: {
        backgroundColor: PALETTE.superficie,
        borderWidth: 1,
        borderColor: PALETTE.borde,
        borderRadius: 12,
        padding: 14,
        marginVertical: 6,
    },
    nombre: { fontSize: 16, color: PALETTE.principal, fontWeight: '800' },
    dato: { color: PALETTE.secundario, fontSize: 12, marginTop: 4 },
    acciones: { flexDirection: 'row', gap: 10, marginTop: 10 },
    accion: { flex: 1, borderRadius: 10, padding: 11 },
    accionPrincipal: { backgroundColor: PALETTE.acento },
    accionSuave: { backgroundColor: PALETTE.acentoClaro },
    accionPeligro: { backgroundColor: PALETTE.error },
    accionBlanco: { color: PALETTE.superficie, fontWeight: '800', textAlign: 'center' },
    accionTexto: { color: PALETTE.principal, fontWeight: '800', textAlign: 'center' },
    renovacionesBoton: { marginTop: 12, alignSelf: 'flex-start', paddingVertical: 4 },
    renovacionesTexto: { color: PALETTE.acento, fontWeight: '800', fontSize: 12 },
    renovacionesCaja: {
        marginTop: 6,
        backgroundColor: PALETTE.fondo,
        borderRadius: 10,
        padding: 11,
    },
    deshabilitado: { opacity: 0.5 },
    etiqueta: {
        fontWeight: '800',
        color: PALETTE.principal,
        marginTop: 16,
        marginBottom: 8,
        fontSize: 12,
    },
    filtros: { flexDirection: 'row', gap: 8, marginBottom: 10 },
    chip: {
        flex: 1,
        paddingVertical: 9,
        borderRadius: 10,
        borderWidth: 1,
        borderColor: PALETTE.borde,
        backgroundColor: PALETTE.superficie,
    },
    chipElegido: { backgroundColor: PALETTE.acentoClaro, borderColor: PALETTE.acento },
    chipTexto: { textAlign: 'center', color: PALETTE.principal, fontWeight: '700', fontSize: 12 },
    chipTextoElegido: { color: PALETTE.acento, fontWeight: '800' },
    entrada: {
        backgroundColor: PALETTE.superficie,
        padding: 12,
        borderWidth: 1,
        borderColor: PALETTE.borde,
        borderRadius: 10,
        color: PALETTE.principal,
    },
    fondoModal: {
        flex: 1,
        backgroundColor: 'rgba(0,0,0,0.45)',
        justifyContent: 'center',
        padding: 20,
    },
    modal: {
        backgroundColor: PALETTE.superficie,
        borderRadius: 14,
        padding: 18,
    },
    modalTitulo: { fontSize: 19, fontWeight: '800', color: PALETTE.principal },
    modalDato: { color: PALETTE.secundario, marginTop: 4, marginBottom: 8 },
    areaModal: { minHeight: 80, textAlignVertical: 'top' },
    modalAyuda: { color: PALETTE.secundario, fontSize: 12, marginTop: 8 },
});
