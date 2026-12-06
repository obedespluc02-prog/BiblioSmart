import { useCallback, useState } from 'react';
import { useFocusEffect, useLocalSearchParams, useRouter } from 'expo-router';
import { ActivityIndicator, Alert, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Boton } from '../../../components/Boton';
import { FotoLibro } from '../../../components/FotoLibro';
import { ReturnButton } from '../../../components/ReturnButton';
import { eliminarFotoLibro } from '../../../infra/http/fotosApi';
import { librosApi, type LibroDto } from '../../../infra/http/librosApi';
import { reservasApi } from '../../../infra/http/reservasApi';
import { leerIdPositivo } from '../../../utils/routeParams';
import { useAuth } from '../../../state/AuthContext';
import { PALETTE } from '../../../theme/palette';

/**
 * Ruta /remoto/libros/1, /2, ... : ficha REAL de PostgreSQL.
 * - useFocusEffect: al volver de editar, muestra los datos nuevos.
 * - Eliminar: DELETE; si el libro tiene ejemplares, el backend responde 409.
 */
export default function DetalleLibroRemoto() {
    const { id } = useLocalSearchParams<{ id: string }>();
    const router = useRouter();
    const { esPersonal, perfil } = useAuth();
    const idNumerico = leerIdPositivo(id);
    const [libro, setLibro] = useState<LibroDto | null>(null);
    const [error, setError] = useState('');
    const [cargando, setCargando] = useState(true);
    const [eliminando, setEliminando] = useState(false);
    const [reservando, setReservando] = useState(false);
    const [borrandoFoto, setBorrandoFoto] = useState(false);

    const cargar = useCallback(async () => {
        if (!idNumerico) {
            setError('ID incorrecto: la ruta debe ser un número positivo.');
            setCargando(false);
            return;
        }
        setCargando(true);
        setError('');
        try {
            setLibro(await librosApi.obtener(idNumerico));
        } catch (e) {
            setError(e instanceof Error ? e.message : 'Error inesperado');
        } finally {
            setCargando(false);
        }
    }, [idNumerico]);

    useFocusEffect(useCallback(() => { void cargar(); }, [cargar]));

    function confirmarEliminar() {
        if (!libro || eliminando) return;
        Alert.alert('Eliminar de PostgreSQL', `¿Eliminar "${libro.titulo}"?`, [
            { text: 'Cancelar', style: 'cancel' },
            { text: 'Eliminar', style: 'destructive', onPress: () => { void borrar(); } },
        ]);
    }

    async function borrar() {
        if (!libro) return;
        setEliminando(true);
        try {
            await librosApi.eliminar(Number(libro.id));
            // Eliminación -> lista (que se recarga al enfocar).
            if (router.canGoBack()) router.back();
            else router.replace('/remoto/libros');
        } catch (e) {
            Alert.alert('No fue posible eliminar', e instanceof Error ? e.message : 'Error inesperado');
        } finally {
            setEliminando(false);
        }
    }

    async function reservar() {
        if (!libro || reservando) return;
        setReservando(true);
        try {
            await reservasApi.crearMia(Number(libro.id));
            Alert.alert(
                'Reserva creada',
                'Tu reserva quedó registrada. Revisa la fecha límite de retiro en «Mi sesión».',
            );
        } catch (e) {
            Alert.alert('No se pudo reservar', e instanceof Error ? e.message : 'Error inesperado');
        } finally {
            setReservando(false);
        }
    }

    async function quitarFoto() {
        if (!libro || borrandoFoto) return;
        setBorrandoFoto(true);
        try {
            await eliminarFotoLibro(Number(libro.id));
            Alert.alert('Portada eliminada', 'El libro volverá a mostrar su inicial.');
            await cargar();
        } catch (e) {
            Alert.alert('No se pudo quitar', e instanceof Error ? e.message : 'Error inesperado');
        } finally {
            setBorrandoFoto(false);
        }
    }

    function confirmarQuitarFoto() {
        Alert.alert(
            'Quitar portada',
            '¿Eliminar la portada del libro? El archivo se borra del servidor.',
            [
                { text: 'Cancelar', style: 'cancel' },
                { text: 'Quitar', style: 'destructive', onPress: () => void quitarFoto() },
            ],
        );
    }

    return <ScrollView contentContainerStyle={styles.contenido}>
        <ReturnButton destinoSiNoHayHistorial="/remoto/libros" />
        <Text style={styles.titulo}>{esPersonal ? 'Detalle remoto' : 'Ficha del libro'}</Text>
        {cargando && <ActivityIndicator size="large" color={PALETTE.acento} />}
        {!!error && <Text accessibilityRole="alert" style={styles.error}>{error}</Text>}
        {libro && <>
            <View style={styles.portada}>
                <FotoLibro idLibro={libro.id} titulo={libro.titulo} foto={libro.foto} alto={210} />
            </View>
            <Text style={styles.nombre}>{libro.titulo}</Text>
            <Text style={styles.dato}>Editorial: {libro.editorial}</Text>
            <Text style={styles.dato}>
                Autores: {libro.autores.length > 0 ? libro.autores.join(', ') : 'Sin autor asignado'}
            </Text>
            <Text style={styles.dato}>Categoría: {libro.categoria}</Text>
            <Text style={styles.dato}>Año de publicación: {libro.anioPublicacion}</Text>
            <Text style={styles.dato}>ISBN: {libro.isbn}</Text>
            <Text style={[styles.dato, libro.ejemplaresDisponibles > 0
                ? styles.disponible
                : styles.agotado]}>
                {libro.ejemplaresDisponibles > 0
                    ? `${libro.ejemplaresDisponibles} ejemplar(es) disponible(s) para préstamo`
                    : 'Sin ejemplares disponibles en este momento'}
            </Text>
            {esPersonal && <Text style={styles.dato}>ID en PostgreSQL: {libro.id}</Text>}
            {esPersonal ? <>
                {libro.foto && <Boton
                    titulo="Quitar portada"
                    variante="peligroSuave"
                    compacto
                    cargando={borrandoFoto}
                    textoCargando="Quitando…"
                    onPress={confirmarQuitarFoto}
                    estilo={styles.quitarFoto}
                />}
                <Boton
                    titulo="Reservar para un lector"
                    variante="secundario"
                    onPress={() => router.push({ pathname: '/remoto/reservas/nuevo', params: { idLibro: libro.id } })}
                    estilo={styles.boton}
                />
                <Boton
                    titulo="Editar en PostgreSQL"
                    onPress={() => router.push({ pathname: '/remoto/libros/editar/[id]', params: { id: libro.id } })}
                    estilo={styles.boton}
                />
                <Boton
                    titulo="Eliminar de PostgreSQL"
                    variante="peligro"
                    cargando={eliminando}
                    textoCargando="Eliminando…"
                    onPress={confirmarEliminar}
                    estilo={styles.peligro}
                />
                <Text style={styles.aviso}>
                    Si el libro tiene ejemplares, el backend rechaza la eliminación con 409:
                    la FK protege la integridad aunque la pantalla se manipule.
                </Text>
            </> : <>
                {perfil?.idLector !== null && perfil?.idLector !== undefined && <Boton
                    titulo="Reservar este libro"
                    cargando={reservando}
                    textoCargando="Reservando…"
                    onPress={() => void reservar()}
                    estilo={styles.boton}
                />}
                <Text style={styles.aviso}>
                    Tu rol es de consulta: editar y eliminar libros es tarea del personal de
                    biblioteca. La reserva se registra a tu nombre desde el token.
                </Text>
            </>}
        </>}
    </ScrollView>;
}

const styles = StyleSheet.create({
    contenido: { padding: 20, paddingBottom: 45 },
    titulo: { fontSize: 18, fontWeight: '800', color: PALETTE.secundario, marginBottom: 14 },
    portada: { alignItems: 'center', marginBottom: 14 },
    nombre: { fontSize: 24, fontWeight: '800', color: PALETTE.principal },
    dato: { color: PALETTE.secundario, marginTop: 12, lineHeight: 22 },
    disponible: { color: PALETTE.acento, fontWeight: '800' },
    agotado: { color: PALETTE.error, fontWeight: '800' },
    error: { color: PALETTE.error, marginTop: 12 },
    // El aspecto de los botones lo aporta <Boton>; aquí solo la separación.
    quitarFoto: { marginTop: 16 },
    boton: { marginTop: 22 },
    peligro: { marginTop: 12 },
    aviso: { marginTop: 22, color: PALETTE.acento, lineHeight: 21, fontSize: 13 },
});
