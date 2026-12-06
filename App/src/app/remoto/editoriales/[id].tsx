import { useCallback, useState } from 'react';
import { useFocusEffect, useLocalSearchParams, useRouter } from 'expo-router';
import { ActivityIndicator, Alert, ScrollView, StyleSheet, Text } from 'react-native';
import { Boton } from '../../../components/Boton';
import { ReturnButton } from '../../../components/ReturnButton';
import { ApiError } from '../../../infra/http/apiClient';
import { editorialesApi, type EditorialDto } from '../../../infra/http/editorialesApi';
import { leerIdPositivo } from '../../../utils/routeParams';
import { useAuth } from '../../../state/AuthContext';
import { PALETTE } from '../../../theme/palette';

/**
 * Ruta /remoto/editoriales/1, /2, ... : ficha REAL de PostgreSQL.
 * - useFocusEffect: al volver de editar, vuelve a consultar y muestra el nombre nuevo.
 * - Eliminar: DELETE; si el backend responde 409, se explica que tiene libros asociados.
 */
export default function DetalleEditorialRemota() {
    const { id } = useLocalSearchParams<{ id: string }>();
    const router = useRouter();
    const { esPersonal } = useAuth();
    const idNumerico = leerIdPositivo(id);
    const [editorial, setEditorial] = useState<EditorialDto | null>(null);
    const [error, setError] = useState('');
    const [cargando, setCargando] = useState(true);
    const [eliminando, setEliminando] = useState(false);

    const cargar = useCallback(async () => {
        if (!idNumerico) {
            setError('ID incorrecto: la ruta debe ser un número positivo.');
            setCargando(false);
            return;
        }
        setCargando(true);
        setError('');
        try {
            setEditorial(await editorialesApi.obtener(idNumerico));
        } catch (e) {
            setError(e instanceof Error ? e.message : 'Error inesperado');
        } finally {
            setCargando(false);
        }
    }, [idNumerico]);

    useFocusEffect(useCallback(() => { void cargar(); }, [cargar]));

    function confirmarEliminar() {
        if (!editorial || eliminando) return;
        Alert.alert('Eliminar de PostgreSQL', `¿Eliminar "${editorial.nombre}"?`, [
            { text: 'Cancelar', style: 'cancel' },
            {
                text: 'Eliminar', style: 'destructive',
                onPress: () => { void borrar(); },
            },
        ]);
    }

    async function borrar() {
        if (!editorial) return;
        setEliminando(true);
        try {
            await editorialesApi.eliminar(editorial.id);
            // Eliminación -> lista (que se recarga al enfocar).
            if (router.canGoBack()) router.back();
            else router.replace('/remoto/editoriales');
        } catch (e) {
            const mensaje = e instanceof ApiError && e.status === 409
                ? 'No se puede eliminar: la editorial tiene libros asociados (regla 1:N del servidor).'
                : e instanceof Error ? e.message : 'Error inesperado';
            Alert.alert('No fue posible eliminar', mensaje);
        } finally {
            setEliminando(false);
        }
    }

    return <ScrollView contentContainerStyle={styles.contenido}>
        <ReturnButton destinoSiNoHayHistorial="/remoto/editoriales" />
        <Text style={styles.titulo}>Detalle remoto</Text>
        {cargando && <ActivityIndicator size="large" color={PALETTE.acento} />}
        {!!error && <Text accessibilityRole="alert" style={styles.error}>{error}</Text>}
        {editorial && <>
            <Text style={styles.nombre}>{editorial.nombre}</Text>
            <Text style={styles.dato}>ID en PostgreSQL: {editorial.id}</Text>
            <Text style={styles.dato}>Consulta ejecutada: GET /api/editoriales/{editorial.id}</Text>
            {esPersonal ? <>
                <Boton
                    titulo="Editar en PostgreSQL"
                    onPress={() => router.push({ pathname: '/remoto/editoriales/editar/[id]', params: { id: String(editorial.id) } })}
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
                    Si la editorial tiene libros, el backend rechaza la eliminación con 409:
                    es la regla 1:N aplicada en el servidor.
                </Text>
            </> : <Text style={styles.aviso}>
                Tu rol es de consulta: editar y eliminar editoriales es tarea del personal
                de biblioteca.
            </Text>}
        </>}
    </ScrollView>;
}

const styles = StyleSheet.create({
    contenido: { padding: 20, paddingBottom: 45 },
    titulo: { fontSize: 18, fontWeight: '800', color: PALETTE.secundario, marginBottom: 14 },
    nombre: { fontSize: 24, fontWeight: '800', color: PALETTE.principal },
    dato: { color: PALETTE.secundario, marginTop: 12, lineHeight: 22 },
    error: { color: PALETTE.error, marginTop: 12 },
    // El aspecto lo aporta <Boton>; aquí solo la separación superior.
    boton: { marginTop: 22 },
    peligro: { marginTop: 12 },
    aviso: { marginTop: 22, color: PALETTE.acento, lineHeight: 21, fontSize: 13 },
});
