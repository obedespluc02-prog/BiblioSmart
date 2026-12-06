import { useCallback, useState } from 'react';
import { Link, useFocusEffect, useRouter } from 'expo-router';
import { ActivityIndicator, Alert, FlatList, Pressable, StyleSheet, Text, View } from 'react-native';
import { ReturnButton } from '../../../components/ReturnButton';
import { rolesApi, type RolDto } from '../../../infra/http/rolesApi';
import { PALETTE } from '../../../theme/palette';

/**
 * Ruta /remoto/roles : los permisos que viajan en el JWT (solo ADMINISTRADOR).
 *
 *   GET    /api/roles      -> lista
 *   POST   /api/roles      -> alta
 *   PUT    /api/roles/{id} -> edición
 *   DELETE /api/roles/{id} -> 204; 409 si el rol tiene usuarios asignados
 *
 * Los tres roles base los crea la migración V2, pero el backend permite el CRUD
 * completo y la app lo ofrece al administrador.
 */
export default function RolesRemotos() {
    const router = useRouter();
    const [roles, setRoles] = useState<RolDto[]>([]);
    const [cargando, setCargando] = useState(true);
    const [error, setError] = useState('');
    const [borrandoId, setBorrandoId] = useState<number | null>(null);

    const cargar = useCallback(async () => {
        setCargando(true);
        setError('');
        try {
            setRoles(await rolesApi.listar());
        } catch (e) {
            setError(e instanceof Error ? e.message : 'Error inesperado');
        } finally {
            setCargando(false);
        }
    }, []);

    useFocusEffect(useCallback(() => { void cargar(); }, [cargar]));

    async function eliminar(rol: RolDto) {
        setBorrandoId(rol.id);
        try {
            await rolesApi.eliminar(rol.id);
            await cargar();
        } catch (e) {
            Alert.alert('No se eliminó el rol', e instanceof Error ? e.message : 'Error inesperado');
        } finally {
            setBorrandoId(null);
        }
    }

    function confirmarEliminar(rol: RolDto) {
        Alert.alert(
            'Eliminar rol',
            `¿Eliminar el rol «${rol.nombreRol}»? Si tiene usuarios asignados, el backend responderá 409.`,
            [
                { text: 'Cancelar', style: 'cancel' },
                { text: 'Eliminar', style: 'destructive', onPress: () => void eliminar(rol) },
            ],
        );
    }

    return <FlatList
        contentContainerStyle={styles.contenido}
        data={roles}
        keyExtractor={item => String(item.id)}
        ListHeaderComponent={<View>
            <ReturnButton destinoSiNoHayHistorial="/remoto" />
            <Text style={styles.titulo}>Roles del sistema</Text>
            <Text style={styles.ayuda}>
                El rol viaja en el token JWT como ROLE_&lt;NOMBRE&gt;. La matriz la
                aplica Spring: la configuración de roles es solo del ADMINISTRADOR.
            </Text>
            <Link href="/remoto/roles/nuevo" asChild>
                <Pressable style={styles.boton} accessibilityRole="link">
                    <Text style={styles.blanco}>+ Nuevo rol</Text>
                </Pressable>
            </Link>
            <Pressable
                accessibilityRole="button"
                onPress={() => void cargar()}
                style={styles.secundario}
            >
                <Text style={styles.recargar}>Recargar ↻ lista</Text>
            </Pressable>
            {cargando && <ActivityIndicator />}
            {!!error && <Text accessibilityRole="alert" style={styles.error}>{error}</Text>}
        </View>}
        renderItem={({ item }) => <View style={styles.tarjeta}>
            <Pressable
                accessibilityRole="button"
                onPress={() => router.push({
                    pathname: '/remoto/roles/editar/[id]',
                    params: { id: String(item.id) },
                })}
            >
                <Text style={styles.nombre}>{item.nombreRol}</Text>
                <Text style={styles.dato}>ID en PostgreSQL: {item.id}</Text>
                <Text style={styles.descripcion}>{item.descripcion ?? 'Sin descripción.'}</Text>
            </Pressable>
            <View style={styles.acciones}>
                <Pressable
                    accessibilityRole="link"
                    accessibilityLabel={`Editar ${item.nombreRol}`}
                    onPress={() => router.push({
                        pathname: '/remoto/roles/editar/[id]',
                        params: { id: String(item.id) },
                    })}
                    style={styles.accion}
                >
                    <Text style={styles.accionTexto}>Editar</Text>
                </Pressable>
                <Pressable
                    accessibilityRole="button"
                    accessibilityLabel={`Eliminar ${item.nombreRol}`}
                    disabled={borrandoId === item.id}
                    onPress={() => confirmarEliminar(item)}
                    style={[styles.accion, borrandoId === item.id && styles.deshabilitado]}
                >
                    <Text style={styles.eliminarTexto}>
                        {borrandoId === item.id ? '…' : 'Eliminar'}
                    </Text>
                </Pressable>
            </View>
        </View>}
        ListEmptyComponent={
            !cargando && !error
                ? <Text style={styles.vacio}>No hay roles registrados.</Text>
                : undefined
        }
        ListFooterComponent={<Text style={styles.pie}>
            Los roles base (LECTOR, BIBLIOTECARIO, ADMINISTRADOR) son la configuración
            del sistema. Para asignar uno, edita un usuario.
        </Text>}
    />;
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
    tarjeta: {
        backgroundColor: PALETTE.superficie,
        borderWidth: 1,
        borderColor: PALETTE.borde,
        borderRadius: 12,
        marginVertical: 6,
        padding: 16,
    },
    nombre: { fontSize: 17, color: PALETTE.principal, fontWeight: '800' },
    dato: { color: PALETTE.secundario, fontSize: 12, marginTop: 3 },
    descripcion: { color: PALETTE.principal, marginTop: 8, lineHeight: 20 },
    acciones: { flexDirection: 'row', gap: 10, marginTop: 12 },
    accion: {
        flex: 1,
        borderRadius: 10,
        padding: 10,
        backgroundColor: PALETTE.acentoClaro,
    },
    accionTexto: { textAlign: 'center', color: PALETTE.principal, fontWeight: '800', fontSize: 12 },
    eliminarTexto: { textAlign: 'center', color: PALETTE.error, fontWeight: '800', fontSize: 12 },
    deshabilitado: { opacity: 0.5 },
    vacio: { color: PALETTE.secundario, marginTop: 12 },
    pie: { color: PALETTE.secundario, lineHeight: 20, fontSize: 12, marginTop: 18 },
});
