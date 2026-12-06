import { useCallback, useState } from 'react';
import { Link, useFocusEffect } from 'expo-router';
import { ActivityIndicator, Alert, FlatList, Pressable, StyleSheet, Text, View } from 'react-native';
import { ReturnButton } from '../../../components/ReturnButton';
import { reservasApi, type EstadoReserva, type ReservaDto } from '../../../infra/http/reservasApi';
import { PALETTE } from '../../../theme/palette';

/** Orden de trabajo: primero lo que hay que atender. */
const ORDEN: Record<EstadoReserva, number> = {
    PRIORIZADA: 0,
    ACTIVA: 1,
    VENCIDA: 2,
    ATENDIDA: 3,
    CANCELADA: 4,
};

/**
 * Ruta /remoto/reservas : reservas de todos los lectores (solo personal).
 *
 *   GET  /api/reservas                    -> lista completa
 *   POST /api/reservas/liberar-vencidas   -> marca VENCIDA las que pasaron el plazo
 *   DELETE /api/reservas/{id}             -> cancelación administrativa
 *
 * Flujo: el lector reserva un título (3 días) → al devolverse un ejemplar, la
 * reserva más antigua pasa a PRIORIZADA y la copia queda RESERVADO → el personal
 * registra el préstamo de esa copia y la reserva pasa a ATENDIDA.
 */
export default function ReservasRemotas() {
    const [reservas, setReservas] = useState<ReservaDto[]>([]);
    const [cargando, setCargando] = useState(true);
    const [error, setError] = useState('');
    const [ocupadoId, setOcupadoId] = useState<number | null>(null);
    const [liberando, setLiberando] = useState(false);
    const [verHistorial, setVerHistorial] = useState(false);

    const cargar = useCallback(async () => {
        setCargando(true);
        setError('');
        try {
            const lista = await reservasApi.listar(0, 200);
            setReservas([...lista].sort((a, b) => {
                const porEstado = ORDEN[a.estado] - ORDEN[b.estado];
                if (porEstado !== 0) return porEstado;
                return b.fechaReserva.localeCompare(a.fechaReserva);
            }));
        } catch (e) {
            setError(e instanceof Error ? e.message : 'Error inesperado');
        } finally {
            setCargando(false);
        }
    }, []);

    useFocusEffect(useCallback(() => { void cargar(); }, [cargar]));

    const priorizadas = reservas.filter(reserva => reserva.estado === 'PRIORIZADA');
    const enCurso = reservas.filter(
        reserva => reserva.estado === 'PRIORIZADA' || reserva.estado === 'ACTIVA',
    );
    const historial = reservas.filter(
        reserva => reserva.estado === 'VENCIDA'
            || reserva.estado === 'ATENDIDA'
            || reserva.estado === 'CANCELADA',
    );
    // Las cerradas no se mezclan por defecto: con los años se acumulan y
    // esconden lo que de verdad hay que atender.
    const visibles = verHistorial ? reservas : enCurso;

    async function cancelar(reserva: ReservaDto) {
        setOcupadoId(reserva.id);
        try {
            await reservasApi.cancelar(reserva.id);
            Alert.alert('Reserva cancelada', `La reserva de ${reserva.nroLector} ya no está activa.`);
            await cargar();
        } catch (e) {
            Alert.alert('No se pudo cancelar', e instanceof Error ? e.message : 'Error inesperado');
        } finally {
            setOcupadoId(null);
        }
    }

    function confirmarCancelar(reserva: ReservaDto) {
        Alert.alert(
            'Cancelar reserva',
            reserva.estado === 'PRIORIZADA'
                ? `¿Cancelar la reserva de ${reserva.nroLector} para «${reserva.tituloLibro}»? La copia apartada se libera (o pasa a la siguiente reserva en espera).`
                : `¿Cancelar la reserva de ${reserva.nroLector} para «${reserva.tituloLibro}»?`,
            [
                { text: 'Volver', style: 'cancel' },
                { text: 'Cancelar reserva', style: 'destructive', onPress: () => void cancelar(reserva) },
            ],
        );
    }

    async function liberarVencidas() {
        setLiberando(true);
        try {
            const marcadas = await reservasApi.liberarVencidas();
            Alert.alert(
                'Reservas vencidas',
                marcadas.length === 0
                    ? 'Ninguna reserva pasó su fecha límite de retiro.'
                    : `Se marcaron ${marcadas.length} reserva(s) como VENCIDA.`,
            );
            await cargar();
        } catch (e) {
            Alert.alert('No se pudo liberar', e instanceof Error ? e.message : 'Error inesperado');
        } finally {
            setLiberando(false);
        }
    }

    return <FlatList
        contentContainerStyle={styles.contenido}
        data={visibles}
        keyExtractor={item => String(item.id)}
        refreshing={cargando}
        onRefresh={() => void cargar()}
        ListHeaderComponent={<View>
            <ReturnButton destinoSiNoHayHistorial="/remoto" />
            <Text style={styles.titulo}>Reservas</Text>
            <Text style={styles.ayuda}>
                Una reserva aparta un título por 3 días. Cuando se devuelve un ejemplar,
                la reserva más antigua pasa a PRIORIZADA y esa copia queda RESERVADO: al
                registrar el préstamo, la reserva se marca ATENDIDA. «Marcar vencidas»
                pasa a VENCIDA las reservas que ya pasaron su fecha límite.
            </Text>

            <Link href="/remoto/reservas/nuevo" asChild>
                <Pressable style={styles.boton} accessibilityRole="link">
                    <Text style={styles.blanco}>+ Nueva reserva para un lector</Text>
                </Pressable>
            </Link>

            <Pressable
                accessibilityRole="button"
                onPress={() => void cargar()}
                style={styles.secundario}
            >
                <Text style={styles.recargar}>Recargar ↻</Text>
            </Pressable>

            <Pressable
                accessibilityRole="button"
                disabled={liberando}
                onPress={() => void liberarVencidas()}
                style={[styles.botonSuave, liberando && styles.deshabilitado]}
            >
                <Text style={styles.textoSuave}>
                    {liberando ? 'Revisando…' : 'Marcar vencidas'}
                </Text>
            </Pressable>

            {cargando && <ActivityIndicator />}
            {!!error && <Text accessibilityRole="alert" style={styles.error}>{error}</Text>}

            {priorizadas.length > 0 && <View style={styles.priorizadaCaja}>
                <Text style={styles.priorizadaTitulo}>Listas para retirar ({priorizadas.length})</Text>
                {priorizadas.map(item => <Text key={item.id} style={styles.priorizadaTexto}>
                    · {item.nroLector} · {item.tituloLibro} · hasta {item.fechaLimiteRetiro}
                </Text>)}
            </View>}

            <Text style={styles.seccion}>
                {verHistorial
                    ? `Todas las reservas (${reservas.length})`
                    : `Reservas por atender (${enCurso.length})`}
            </Text>
            <Text style={styles.dato}>
                {enCurso.length} por atender · {historial.length} en historial
            </Text>

            {historial.length > 0 && <Pressable
                accessibilityRole="button"
                onPress={() => setVerHistorial(actual => !actual)}
                style={styles.secundario}
            >
                <Text style={styles.recargar}>
                    {verHistorial ? 'Ocultar historial' : `Ver historial (${historial.length})`}
                </Text>
            </Pressable>}
        </View>}
        renderItem={({ item }) => <View style={[
            styles.tarjeta,
            item.estado === 'PRIORIZADA' && styles.tarjetaPriorizada,
        ]}>
            <Text style={styles.nombre}>{item.tituloLibro}</Text>
            <Text style={styles.dato}>Lector: {item.nroLector}</Text>
            <Text style={styles.dato}>
                Reservada: {item.fechaReserva} · retirar antes del {item.fechaLimiteRetiro}
            </Text>
            <View style={styles.filaEstado}>
                <Text style={[styles.estado, item.estado === 'PRIORIZADA' && styles.estadoFuerte]}>
                    {item.estado}
                </Text>
            </View>

            {item.estado === 'PRIORIZADA' && <Text style={styles.pista}>
                Hay un ejemplar RESERVADO para este lector. Regístralo en Préstamos para
                atender la reserva.
            </Text>}

            {item.estado === 'PRIORIZADA' && <Link
                href={{
                    pathname: '/remoto/prestamos/nuevo',
                    params: {
                        idLector: String(item.idLector),
                        idLibro: String(item.idLibro),
                    },
                }}
                asChild
            >
                <Pressable style={styles.accion} accessibilityRole="link">
                    <Text style={styles.accionBlanco}>Registrar préstamo →</Text>
                </Pressable>
            </Link>}

            {(item.estado === 'ACTIVA' || item.estado === 'PRIORIZADA') && <Pressable
                accessibilityRole="button"
                disabled={ocupadoId === item.id}
                onPress={() => confirmarCancelar(item)}
                style={[styles.accionSuave, ocupadoId === item.id && styles.deshabilitado]}
            >
                <Text style={styles.accionTexto}>
                    {ocupadoId === item.id
                        ? 'Cancelando…'
                        : item.estado === 'PRIORIZADA'
                            ? 'Cancelar y liberar ejemplar'
                            : 'Cancelar reserva'}
                </Text>
            </Pressable>}
        </View>}
        ListEmptyComponent={
            !cargando && !error
                ? <Text style={styles.vacio}>
                    {verHistorial
                        ? 'No hay reservas registradas. Los lectores las crean desde la ficha de un libro con «Reservar este libro», o el personal con «+ Nueva reserva para un lector».'
                        : 'No hay reservas por atender. Toca «Ver historial» para consultar las atendidas, vencidas y canceladas.'}
                </Text>
                : undefined
        }
    />;
}

const styles = StyleSheet.create({
    contenido: { padding: 18, paddingBottom: 45 },
    titulo: { fontSize: 23, fontWeight: '800', color: PALETTE.principal },
    ayuda: { color: PALETTE.secundario, lineHeight: 21, marginTop: 10 },
    secundario: { marginVertical: 12, alignSelf: 'flex-start', paddingVertical: 4 },
    recargar: { color: PALETTE.acento, fontWeight: '800' },
    boton: { backgroundColor: PALETTE.acento, borderRadius: 12, padding: 15, marginTop: 15 },
    blanco: { color: PALETTE.superficie, fontWeight: '800', textAlign: 'center' },
    botonSuave: {
        backgroundColor: PALETTE.acentoClaro,
        borderRadius: 10,
        padding: 13,
        marginBottom: 8,
    },
    textoSuave: { textAlign: 'center', color: PALETTE.principal, fontWeight: '800' },
    error: { color: PALETTE.error, marginVertical: 10 },
    priorizadaCaja: {
        backgroundColor: PALETTE.principal,
        borderRadius: 12,
        padding: 13,
        marginBottom: 6,
    },
    priorizadaTitulo: { color: PALETTE.superficie, fontWeight: '800' },
    priorizadaTexto: { color: PALETTE.acentoClaro, fontSize: 12, marginTop: 4 },
    seccion: { marginTop: 18, marginBottom: 6, fontWeight: '800', color: PALETTE.principal, fontSize: 16 },
    tarjeta: {
        backgroundColor: PALETTE.superficie,
        borderWidth: 1,
        borderColor: PALETTE.borde,
        borderRadius: 12,
        padding: 14,
        marginVertical: 6,
    },
    tarjetaPriorizada: { borderColor: PALETTE.acento, borderWidth: 2 },
    nombre: { fontSize: 16, color: PALETTE.principal, fontWeight: '800' },
    dato: { color: PALETTE.secundario, fontSize: 12, marginTop: 4 },
    filaEstado: { flexDirection: 'row', marginTop: 8 },
    estado: {
        fontSize: 11,
        fontWeight: '800',
        color: PALETTE.secundario,
        backgroundColor: PALETTE.fondo,
        paddingHorizontal: 10,
        paddingVertical: 3,
        borderRadius: 999,
    },
    estadoFuerte: { color: PALETTE.superficie, backgroundColor: PALETTE.acento },
    pista: { marginTop: 10, color: PALETTE.secundario, fontSize: 12, lineHeight: 18 },
    accion: { marginTop: 10, borderRadius: 10, padding: 12, backgroundColor: PALETTE.acento },
    accionSuave: {
        marginTop: 8,
        borderRadius: 10,
        padding: 12,
        backgroundColor: PALETTE.acentoClaro,
    },
    accionBlanco: { color: PALETTE.superficie, fontWeight: '800', textAlign: 'center' },
    accionTexto: { color: PALETTE.principal, fontWeight: '800', textAlign: 'center' },
    deshabilitado: { opacity: 0.5 },
    vacio: { color: PALETTE.secundario, marginTop: 12, lineHeight: 20 },
});
