import { useCallback, useMemo, useState } from 'react';
import { Link, useFocusEffect, useRouter } from 'expo-router';
import { Alert, FlatList, Pressable, StyleSheet, Text, View } from 'react-native';
import { EstadoLista } from '../../../components/EstadoLista';
import { PieDeLista } from '../../../components/PieDeLista';
import { ReturnButton } from '../../../components/ReturnButton';
import { useListaPaginada } from '../../../hooks/useListaPaginada';
import { lectoresApi, type LectorDto } from '../../../infra/http/lectoresApi';
import { usuariosApi, type UsuarioDto } from '../../../infra/http/usuariosApi';
import { useAuth } from '../../../state/AuthContext';
import { PALETTE } from '../../../theme/palette';

const TAMANO = 30;

/**
 * Ruta /remoto/usuarios : quién inicia sesión y con qué rol.
 *
 * GET /api/usuarios es de lectura para cualquier sesión; POST/PUT/DELETE exigen
 * BIBLIOTECARIO o ADMINISTRADOR. Un lector que intente escribir recibe 403 y la
 * app muestra ese mensaje tal cual.
 *
 * Bloque 12: la lista de usuarios se pagina; las fichas (GET /api/lectores) se
 * traen completas para saber quién puede pedir prestado y ofrecer el atajo.
 */
export default function UsuariosRemotos() {
    const router = useRouter();
    const { esAdministrador } = useAuth();
    const [fichas, setFichas] = useState<LectorDto[]>([]);
    const [borrandoId, setBorrandoId] = useState<number | null>(null);

    const lista = useListaPaginada<UsuarioDto>(
        (page, size) => usuariosApi.listarPagina(page, size),
        { tamano: TAMANO },
    );

    const cargarFichas = useCallback(async () => {
        try {
            setFichas(await lectoresApi.listar());
        } catch {
            // El error principal lo muestra la lista de usuarios.
            setFichas([]);
        }
    }, []);

    useFocusEffect(useCallback(() => { void cargarFichas(); }, [cargarFichas]));

    const fichaPorUsuario = useMemo(() => {
        const mapa = new Map<number, LectorDto>();
        fichas.forEach(ficha => {
            if (ficha.idUsuario !== null) mapa.set(ficha.idUsuario, ficha);
        });
        return mapa;
    }, [fichas]);

    async function eliminar(usuario: UsuarioDto) {
        setBorrandoId(usuario.id);
        try {
            await usuariosApi.eliminar(usuario.id);
            await Promise.all([lista.recargar(), cargarFichas()]);
        } catch (e) {
            Alert.alert('No se eliminó', e instanceof Error ? e.message : 'Error inesperado');
        } finally {
            setBorrandoId(null);
        }
    }

    function confirmarEliminar(usuario: UsuarioDto) {
        const ficha = fichaPorUsuario.get(usuario.id);
        Alert.alert(
            'Eliminar usuario',
            ficha
                ? `«${usuario.nombreCompleto}» tiene la ficha ${ficha.nroLector}. Bórrala primero o el backend responderá 409.`
                : `¿Eliminar «${usuario.nombreCompleto}» (@${usuario.username})?`,
            [
                { text: 'Cancelar', style: 'cancel' },
                { text: 'Eliminar', style: 'destructive', onPress: () => void eliminar(usuario) },
            ],
        );
    }

    return <FlatList
        contentContainerStyle={styles.contenido}
        data={lista.items}
        keyExtractor={item => String(item.id)}
        refreshing={lista.refrescando}
        onRefresh={() => void lista.recargar()}
        ListHeaderComponent={<View>
            <ReturnButton destinoSiNoHayHistorial="/remoto" />
            <Text style={styles.titulo}>Usuarios en PostgreSQL</Text>
            <Text style={styles.ayuda}>
                Quién puede iniciar sesión, con qué rol y en qué estado. El rol viaja
                en el JWT. Solo BIBLIOTECARIO y ADMINISTRADOR pueden escribir: un
                lector recibe 403 del backend.
            </Text>
            <Link href="/remoto/usuarios/nuevo" asChild>
                <Pressable style={styles.boton} accessibilityRole="link">
                    <Text style={styles.blanco}>+ Nuevo usuario</Text>
                </Pressable>
            </Link>
            <View style={styles.atajos}>
                <Link href="/remoto/lectores" asChild>
                    <Pressable accessibilityRole="link" style={styles.atajo}>
                        <Text style={styles.atajoTexto}>Lectores →</Text>
                    </Pressable>
                </Link>
                {esAdministrador && <Link href="/remoto/roles" asChild>
                    <Pressable accessibilityRole="link" style={styles.atajo}>
                        <Text style={styles.atajoTexto}>Roles →</Text>
                    </Pressable>
                </Link>}
            </View>
            <Pressable
                accessibilityRole="button"
                onPress={() => void lista.recargar()}
                style={styles.secundario}
            >
                <Text style={styles.recargar}>Recargar ↻ lista</Text>
            </Pressable>
            <EstadoLista
                cargando={lista.cargando}
                error={lista.error}
                hayDatos={lista.items.length > 0}
                onReintentar={() => void lista.recargar()}
                vacio="No hay usuarios registrados."
            />
        </View>}
        renderItem={({ item }) => {
            const ficha = fichaPorUsuario.get(item.id);
            return <View style={styles.fila}>
                <Pressable
                    style={styles.principal}
                    accessibilityRole="button"
                    onPress={() => router.push({
                        pathname: '/remoto/usuarios/editar/[id]',
                        params: { id: String(item.id) },
                    })}
                >
                    <Text style={styles.nombre}>{item.nombreCompleto}</Text>
                    <Text style={styles.dato}>@{item.username} · {item.nombreRol} · {item.estado}</Text>
                    <Text style={[styles.dato, ficha ? styles.conFicha : styles.sinFicha]}>
                        {ficha ? `Lector ${ficha.nroLector}` : 'Sin ficha de lector'}
                    </Text>
                </Pressable>
                {!ficha && <Pressable
                    accessibilityRole="link"
                    accessibilityLabel={`Crear ficha de ${item.nombreCompleto}`}
                    onPress={() => router.push({
                        pathname: '/remoto/lectores/nuevo',
                        params: { idUsuario: String(item.id) },
                    })}
                    style={styles.fichaBoton}
                >
                    <Text style={styles.fichaTexto}>Ficha</Text>
                </Pressable>}
                <Pressable
                    accessibilityRole="button"
                    accessibilityLabel={`Eliminar ${item.nombreCompleto}`}
                    disabled={borrandoId === item.id}
                    onPress={() => confirmarEliminar(item)}
                    style={[styles.eliminar, borrandoId === item.id && styles.deshabilitado]}
                >
                    <Text style={styles.eliminarTexto}>
                        {borrandoId === item.id ? '…' : 'Eliminar'}
                    </Text>
                </Pressable>
            </View>;
        }}
        ListFooterComponent={<PieDeLista
            cargados={lista.items.length}
            total={lista.total}
            tamano={TAMANO}
            cargandoMas={lista.cargandoMas}
            onCargarMas={() => void lista.cargarMas()}
        />}
    />;
}

const styles = StyleSheet.create({
    contenido: { padding: 18, paddingBottom: 45 },
    titulo: { fontSize: 23, fontWeight: '800', color: PALETTE.principal },
    ayuda: { color: PALETTE.secundario, lineHeight: 21, marginTop: 10 },
    boton: { backgroundColor: PALETTE.acento, borderRadius: 12, padding: 15, marginTop: 15 },
    blanco: { color: PALETTE.superficie, fontWeight: '800', textAlign: 'center' },
    atajos: { flexDirection: 'row', gap: 10, marginTop: 10 },
    atajo: {
        flex: 1,
        backgroundColor: PALETTE.acentoClaro,
        borderRadius: 10,
        padding: 11,
    },
    atajoTexto: { color: PALETTE.principal, fontWeight: '800', textAlign: 'center' },
    secundario: { marginVertical: 12, alignSelf: 'flex-start', paddingVertical: 4 },
    recargar: { color: PALETTE.acento, fontWeight: '800' },
    fila: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: PALETTE.superficie,
        borderWidth: 1,
        borderColor: PALETTE.borde,
        borderRadius: 12,
        marginVertical: 6,
        paddingRight: 10,
    },
    principal: { flex: 1, padding: 14 },
    nombre: { fontSize: 16, color: PALETTE.principal, fontWeight: '800', marginBottom: 4 },
    dato: { color: PALETTE.secundario, fontSize: 12, marginTop: 2 },
    conFicha: { color: PALETTE.principal, fontWeight: '700' },
    sinFicha: { color: PALETTE.error },
    fichaBoton: { paddingVertical: 8, paddingHorizontal: 8, borderRadius: 8 },
    fichaTexto: { color: PALETTE.acento, fontWeight: '800', fontSize: 12 },
    eliminar: { paddingVertical: 8, paddingHorizontal: 6, borderRadius: 8 },
    eliminarTexto: { color: PALETTE.error, fontWeight: '800', fontSize: 12 },
    deshabilitado: { opacity: 0.5 },
});
