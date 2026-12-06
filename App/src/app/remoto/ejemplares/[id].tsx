import { useCallback, useState } from 'react';
import { useFocusEffect, useLocalSearchParams, useRouter } from 'expo-router';
import {
    ActivityIndicator,
    Alert,
    Pressable,
    ScrollView,
    StyleSheet,
    Text,
    TextInput,
    View,
} from 'react-native';
import {
    ESTADOS_EJEMPLAR,
    ejemplaresApi,
    type EjemplarDto,
    type EstadoEjemplar,
} from '../../../infra/http/ejemplaresApi';
import { leerIdPositivo } from '../../../utils/routeParams';
import { useAuth } from '../../../state/AuthContext';
import { PALETTE } from '../../../theme/palette';

/**
 * Ruta /remoto/ejemplares/1, ... : detalle real + PATCH de estado + DELETE.
 *
 * El cambio de estado es una decisión de negocio del servidor: si el ejemplar
 * tiene un préstamo activo, el backend responde 409 y la app muestra el motivo.
 */
export default function DetalleEjemplarRemoto() {
    const { id } = useLocalSearchParams<{ id: string }>();
    const router = useRouter();
    const { esPersonal } = useAuth();
    const numero = leerIdPositivo(id);
    const errorId = numero ? '' : 'ID incorrecto: la ruta debe ser un número positivo.';

    const [ejemplar, setEjemplar] = useState<EjemplarDto | null>(null);
    const [error, setError] = useState('');
    const [aviso, setAviso] = useState('');
    const [cambiando, setCambiando] = useState<EstadoEjemplar | null>(null);
    const [eliminando, setEliminando] = useState(false);
    const [codigo, setCodigo] = useState('');
    const [guardandoCodigo, setGuardandoCodigo] = useState(false);

    const cargar = useCallback(async () => {
        if (!numero) return;
        try {
            const actual = await ejemplaresApi.obtener(numero);
            setEjemplar(actual);
            setCodigo(actual.codigo);
            setError('');
        } catch (e) {
            setError(e instanceof Error ? e.message : 'Error inesperado');
        }
    }, [numero]);

    useFocusEffect(useCallback(() => { void cargar(); }, [cargar]));

    async function cambiar(estado: EstadoEjemplar) {
        if (!numero || cambiando || eliminando) return;
        setCambiando(estado);
        setAviso('');
        try {
            const actualizado = await ejemplaresApi.cambiarEstado(numero, estado);
            setEjemplar(actualizado);
            setAviso(`Estado actualizado a ${actualizado.estado}.`);
        } catch (e) {
            Alert.alert('No se cambió el estado', e instanceof Error ? e.message : 'Error inesperado');
        } finally {
            setCambiando(null);
        }
    }

    async function guardarCodigo() {
        if (!numero || guardandoCodigo || eliminando) return;
        const limpio = codigo.trim();
        if (!/^[A-Za-z0-9._-]{3,50}$/.test(limpio)) {
            Alert.alert(
                'Código inválido',
                'De 3 a 50 caracteres: letras, números, punto, guion o guion bajo.',
            );
            return;
        }
        setGuardandoCodigo(true);
        setAviso('');
        try {
            const actualizado = await ejemplaresApi.editarCodigo(numero, limpio);
            setEjemplar(actualizado);
            setCodigo(actualizado.codigo);
            setAviso('Código actualizado.');
        } catch (e) {
            Alert.alert('No se cambió el código', e instanceof Error ? e.message : 'Error inesperado');
        } finally {
            setGuardandoCodigo(false);
        }
    }

    async function eliminar() {
        if (!numero || eliminando) return;
        setEliminando(true);
        try {
            await ejemplaresApi.eliminar(numero);
            // Eliminación -> la lista (regla del proyecto).
            if (router.canGoBack()) router.back();
            else router.replace('/remoto/ejemplares');
        } catch (e) {
            Alert.alert('No se eliminó', e instanceof Error ? e.message : 'Error inesperado');
            setEliminando(false);
        }
    }

    function confirmarEliminar() {
        if (!ejemplar) return;
        Alert.alert(
            'Eliminar ejemplar',
            `¿Eliminar el ejemplar «${ejemplar.codigo}»?`,
            [
                { text: 'Cancelar', style: 'cancel' },
                { text: 'Eliminar', style: 'destructive', onPress: () => void eliminar() },
            ],
        );
    }

    const mensajeError = error || errorId;

    return <ScrollView contentContainerStyle={styles.contenido}>
        {!!mensajeError && <Text accessibilityRole="alert" style={styles.error}>{mensajeError}</Text>}
        {!ejemplar && !mensajeError && <ActivityIndicator size="large" color={PALETTE.acento} />}

        {ejemplar && <>
            <Text style={styles.etiqueta}>CÓDIGO</Text>
            <Text style={styles.codigo}>{ejemplar.codigo}</Text>
            <Text style={styles.dato}>ID en PostgreSQL: {ejemplar.id}</Text>
            <Text style={styles.dato}>Libro: {ejemplar.tituloLibro} (#{ejemplar.idLibro})</Text>

            {esPersonal && <>
                <Text style={styles.etiqueta}>EDITAR CÓDIGO (ETIQUETA)</Text>
                <TextInput
                    accessibilityLabel="Código del ejemplar"
                    placeholder="EJ-001"
                    value={codigo}
                    onChangeText={setCodigo}
                    autoCapitalize="characters"
                    autoCorrect={false}
                    maxLength={50}
                    style={styles.entrada}
                />
                <Pressable
                    accessibilityRole="button"
                    disabled={guardandoCodigo || eliminando || codigo.trim() === ejemplar.codigo}
                    onPress={() => void guardarCodigo()}
                    style={[
                        styles.botonCodigo,
                        (guardandoCodigo || eliminando || codigo.trim() === ejemplar.codigo) && styles.atenuado,
                    ]}
                >
                    <Text style={styles.botonCodigoTexto}>
                        {guardandoCodigo ? 'Guardando…' : 'Guardar código'}
                    </Text>
                </Pressable>
            </>}

            <Text style={styles.etiqueta}>ESTADO ACTUAL</Text>
            <Text style={styles.estado}>{ejemplar.estado}</Text>

            {esPersonal ? <>
                <Text style={styles.etiqueta}>CAMBIAR ESTADO</Text>
                <View style={styles.estados}>
                    {ESTADOS_EJEMPLAR.map(estado => {
                        const actual = estado === ejemplar.estado;
                        const ocupado = cambiando === estado;
                        return <Pressable
                            key={estado}
                            accessibilityRole="button"
                            accessibilityState={{ selected: actual, disabled: actual || cambiando !== null }}
                            disabled={actual || cambiando !== null || eliminando}
                            onPress={() => void cambiar(estado)}
                            style={[
                                styles.chip,
                                actual && styles.chipActual,
                                (cambiando !== null || eliminando) && !actual && styles.atenuado,
                            ]}
                        >
                            <Text style={[styles.chipTexto, actual && styles.chipTextoActual]}>
                                {ocupado ? '…' : estado}
                            </Text>
                        </Pressable>;
                    })}
                </View>

                {!!aviso && <Text style={styles.aviso}>{aviso}</Text>}

                <Pressable
                    accessibilityRole="button"
                    onPress={confirmarEliminar}
                    disabled={eliminando}
                    style={[styles.eliminar, eliminando && styles.atenuado]}
                >
                    <Text style={styles.eliminarTexto}>
                        {eliminando ? 'Eliminando…' : 'Eliminar ejemplar'}
                    </Text>
                </Pressable>

                <Text style={styles.ayuda}>
                    El backend no deja cambiar el estado de un ejemplar con préstamo activo
                    ni eliminarlo si tiene historial: responde 409 con el motivo.
                </Text>
            </> : <Text style={styles.ayuda}>
                Tu rol es de consulta: el estado y la baja del ejemplar los gestiona el
                personal de biblioteca.
            </Text>}
        </>}
    </ScrollView>;
}

const styles = StyleSheet.create({
    contenido: { padding: 18, paddingBottom: 55 },
    etiqueta: { fontWeight: '800', color: PALETTE.principal, marginTop: 22, marginBottom: 8 },
    codigo: { fontSize: 24, fontWeight: '800', color: PALETTE.principal },
    entrada: {
        backgroundColor: PALETTE.superficie,
        padding: 13,
        borderWidth: 1,
        borderColor: PALETTE.borde,
        borderRadius: 10,
        color: PALETTE.principal,
    },
    botonCodigo: {
        marginTop: 10,
        padding: 13,
        borderRadius: 10,
        backgroundColor: PALETTE.acentoClaro,
    },
    botonCodigoTexto: { textAlign: 'center', color: PALETTE.principal, fontWeight: '800' },
    dato: { color: PALETTE.secundario, marginTop: 4 },
    estado: { fontSize: 18, fontWeight: '800', color: PALETTE.acento },
    estados: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
    chip: {
        borderWidth: 1,
        borderColor: PALETTE.borde,
        backgroundColor: PALETTE.superficie,
        borderRadius: 999,
        paddingHorizontal: 14,
        paddingVertical: 8,
    },
    chipActual: { backgroundColor: PALETTE.acentoClaro, borderColor: PALETTE.acento },
    chipTexto: { color: PALETTE.secundario, fontWeight: '700', fontSize: 12 },
    chipTextoActual: { color: PALETTE.acento },
    aviso: { marginTop: 12, color: PALETTE.acento, fontWeight: '700' },
    eliminar: {
        marginTop: 26,
        padding: 16,
        borderRadius: 12,
        borderWidth: 1,
        borderColor: PALETTE.error,
        backgroundColor: PALETTE.superficie,
    },
    eliminarTexto: { textAlign: 'center', color: PALETTE.error, fontWeight: '800' },
    atenuado: { opacity: 0.5 },
    error: { color: PALETTE.error, marginVertical: 8 },
    ayuda: { marginTop: 16, color: PALETTE.secundario, lineHeight: 21 },
});
