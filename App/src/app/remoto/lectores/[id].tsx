import { useCallback, useMemo, useState } from 'react';
import { useFocusEffect, useLocalSearchParams, useRouter } from 'expo-router';
import { ActivityIndicator, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Boton } from '../../../components/Boton';
import { ReturnButton } from '../../../components/ReturnButton';
import { lectoresApi, type LectorDto } from '../../../infra/http/lectoresApi';
import { prestamosApi, type PrestamoDto } from '../../../infra/http/prestamosApi';
import { reservasApi, type ReservaDto } from '../../../infra/http/reservasApi';
import { sancionesApi, type SancionDto } from '../../../infra/http/sancionesApi';
import { leerIdPositivo } from '../../../utils/routeParams';
import { PALETTE } from '../../../theme/palette';

/**
 * Ruta /remoto/lectores/1, ... : ficha del lector con sus movimientos.
 *
 * Reúne en una sola pantalla lo que el personal necesita al atender a un lector:
 * sus datos, cuántos préstamos activos tiene, qué reservas espera y si debe una
 * multa. Cada lista es corta pero se puede recargar al enfocar.
 */
export default function DetalleLectorRemoto() {
    const { id } = useLocalSearchParams<{ id: string }>();
    const router = useRouter();
    const numero = leerIdPositivo(id);
    const [lector, setLector] = useState<LectorDto | null>(null);
    const [prestamos, setPrestamos] = useState<PrestamoDto[]>([]);
    const [reservas, setReservas] = useState<ReservaDto[]>([]);
    const [sanciones, setSanciones] = useState<SancionDto[]>([]);
    const [error, setError] = useState('');
    const [cargando, setCargando] = useState(true);

    const cargar = useCallback(async () => {
        if (!numero) {
            setError('ID incorrecto: la ruta debe ser un número positivo.');
            setCargando(false);
            return;
        }
        setCargando(true);
        setError('');
        const [ficha, prestamosRes, reservasRes, sancionesRes] = await Promise.allSettled([
            lectoresApi.obtener(numero),
            prestamosApi.porLector(numero),
            reservasApi.porLector(numero),
            sancionesApi.porLector(numero),
        ]);
        if (ficha.status === 'fulfilled') setLector(ficha.value);
        else setError(ficha.reason instanceof Error ? ficha.reason.message : 'Error inesperado');
        setPrestamos(prestamosRes.status === 'fulfilled' ? prestamosRes.value : []);
        setReservas(reservasRes.status === 'fulfilled' ? reservasRes.value : []);
        setSanciones(sancionesRes.status === 'fulfilled' ? sancionesRes.value : []);
        setCargando(false);
    }, [numero]);

    useFocusEffect(useCallback(() => { void cargar(); }, [cargar]));

    const resumen = useMemo(() => {
        const prestamosActivos = prestamos.filter(prestamo => prestamo.estado === 'ACTIVO');
        const reservasEnCurso = reservas.filter(
            reserva => reserva.estado === 'ACTIVA' || reserva.estado === 'PRIORIZADA',
        );
        const sancionesActivas = sanciones.filter(sancion => sancion.estado === 'ACTIVA');
        const deuda = sancionesActivas.reduce((total, sancion) => total + sancion.monto, 0);
        return { prestamosActivos, reservasEnCurso, sancionesActivas, deuda };
    }, [prestamos, reservas, sanciones]);

    return <ScrollView contentContainerStyle={styles.contenido}>
        <ReturnButton destinoSiNoHayHistorial="/remoto/lectores" />
        <Text style={styles.titulo}>Ficha del lector</Text>

        {cargando && <ActivityIndicator size="large" color={PALETTE.acento} />}
        {!!error && <Text accessibilityRole="alert" style={styles.error}>{error}</Text>}

        {lector && <>
            <View style={styles.tarjeta}>
                <Text style={styles.nombre}>{lector.nroLector}</Text>
                <Text style={styles.dato}>{lector.nombreCompleto ?? 'Sin usuario vinculado'}</Text>
                <Text style={styles.dato}>
                    {lector.username ? `@${lector.username}` : 'Sin usuario vinculado'}
                </Text>
                <Text style={styles.dato}>Contacto: {lector.datosContacto}</Text>
                <Text style={styles.dato}>Registro: {lector.fechaRegistro}</Text>
                <Text style={styles.dato}>ID en PostgreSQL: {lector.id}</Text>
            </View>

            <View style={styles.resumenFila}>
                <View style={styles.metrica}>
                    <Text style={styles.metricaNumero}>{resumen.prestamosActivos.length}</Text>
                    <Text style={styles.metricaTexto}>préstamos activos</Text>
                </View>
                <View style={styles.metrica}>
                    <Text style={styles.metricaNumero}>{resumen.reservasEnCurso.length}</Text>
                    <Text style={styles.metricaTexto}>reservas en curso</Text>
                </View>
                <View style={styles.metrica}>
                    <Text style={[styles.metricaNumero, resumen.deuda > 0 && styles.deuda]}>
                        {resumen.deuda > 0 ? `$ ${resumen.deuda.toFixed(2)}` : '0'}
                    </Text>
                    <Text style={styles.metricaTexto}>multa pendiente</Text>
                </View>
            </View>

            {resumen.sancionesActivas.length > 0 && <View style={styles.alerta}>
                <Text style={styles.alertaTitulo}>
                    Sanción activa: no puede tomar préstamos
                </Text>
                <Text style={styles.alertaTexto}>
                    Finalízala en Sanciones cuando corresponda. El bloqueo lo aplica el backend.
                </Text>
            </View>}

            <View style={styles.acciones}>
                <Boton
                    titulo="Editar ficha"
                    variante="suave"
                    compacto
                    onPress={() => router.push({ pathname: '/remoto/lectores/editar/[id]', params: { id: String(lector.id) } })}
                    estilo={styles.botonAccion}
                />
                <Boton
                    titulo="Registrar préstamo"
                    compacto
                    onPress={() => router.push({
                        pathname: '/remoto/prestamos/nuevo',
                        params: { idLector: String(lector.id) },
                    })}
                    estilo={styles.botonAccion}
                />
            </View>

            <Text style={styles.seccion}>Préstamos activos</Text>
            {resumen.prestamosActivos.length === 0
                ? <Text style={styles.vacio}>No tiene préstamos activos.</Text>
                : resumen.prestamosActivos.map(prestamo => <View key={prestamo.id} style={styles.item}>
                    <Text style={styles.itemTitulo}>{prestamo.tituloLibro}</Text>
                    <Text style={styles.dato}>
                        {prestamo.codigoEjemplar} · vence {prestamo.fechaVencimiento}
                    </Text>
                </View>)}

            <Text style={styles.seccion}>Reservas en curso</Text>
            {resumen.reservasEnCurso.length === 0
                ? <Text style={styles.vacio}>No tiene reservas en curso.</Text>
                : resumen.reservasEnCurso.map(reserva => <View key={reserva.id} style={styles.item}>
                    <Text style={styles.itemTitulo}>{reserva.tituloLibro}</Text>
                    <Text style={styles.dato}>
                        {reserva.estado} · retirar antes del {reserva.fechaLimiteRetiro}
                    </Text>
                </View>)}

            <Text style={styles.seccion}>Sanciones activas</Text>
            {resumen.sancionesActivas.length === 0
                ? <Text style={styles.vacio}>No tiene sanciones activas.</Text>
                : resumen.sancionesActivas.map(sancion => <View key={sancion.id} style={styles.item}>
                    <Text style={styles.itemTitulo}>{sancion.motivo}</Text>
                    <Text style={styles.dato}>
                        {sancion.fechaInicio} → {sancion.fechaFinal ?? 'sin fecha de fin'}
                        {sancion.monto > 0 ? ` · multa $ ${sancion.monto.toFixed(2)}` : ''}
                    </Text>
                </View>)}
        </>}
    </ScrollView>;
}

const styles = StyleSheet.create({
    contenido: { padding: 18, paddingBottom: 50 },
    titulo: { fontSize: 23, fontWeight: '800', color: PALETTE.principal },
    error: { color: PALETTE.error, marginTop: 12 },
    tarjeta: {
        backgroundColor: PALETTE.superficie,
        borderWidth: 1,
        borderColor: PALETTE.borde,
        borderRadius: 12,
        padding: 16,
        marginTop: 14,
    },
    nombre: { fontSize: 19, fontWeight: '800', color: PALETTE.principal },
    dato: { color: PALETTE.secundario, marginTop: 5 },
    resumenFila: { flexDirection: 'row', gap: 8, marginTop: 12 },
    metrica: {
        flex: 1,
        backgroundColor: PALETTE.acentoClaro,
        borderRadius: 10,
        padding: 11,
    },
    metricaNumero: { color: PALETTE.acento, fontWeight: '800', fontSize: 18 },
    metricaTexto: { color: PALETTE.secundario, fontSize: 11, marginTop: 2 },
    deuda: { color: PALETTE.error },
    alerta: {
        marginTop: 12,
        padding: 13,
        borderRadius: 10,
        backgroundColor: PALETTE.inactivoClaro,
        borderWidth: 1,
        borderColor: PALETTE.inactivo,
    },
    alertaTitulo: { color: PALETTE.inactivo, fontWeight: '800' },
    alertaTexto: { color: PALETTE.inactivo, marginTop: 4, fontSize: 12 },
    acciones: { flexDirection: 'row', gap: 10, marginTop: 14 },
    // <Boton compacto> pone el aspecto; en fila cada botón ocupa media pantalla.
    botonAccion: { flex: 1, alignSelf: 'stretch' },
    seccion: {
        marginTop: 18,
        marginBottom: 6,
        fontWeight: '800',
        color: PALETTE.principal,
        fontSize: 16,
    },
    vacio: { color: PALETTE.secundario },
    item: {
        backgroundColor: PALETTE.superficie,
        borderWidth: 1,
        borderColor: PALETTE.borde,
        borderRadius: 10,
        padding: 12,
        marginTop: 6,
    },
    itemTitulo: { fontWeight: '800', color: PALETTE.principal },
});
