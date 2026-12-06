import { useState } from 'react';
import { Link, useRouter } from 'expo-router';
import { Alert, FlatList, Pressable, StyleSheet, Text, View } from 'react-native';
import { EstadoLista } from '../../../components/EstadoLista';
import { PieDeLista } from '../../../components/PieDeLista';
import { ReturnButton } from '../../../components/ReturnButton';
import { useListaPaginada } from '../../../hooks/useListaPaginada';
import { lectoresApi, type LectorDto } from '../../../infra/http/lectoresApi';
import { PALETTE } from '../../../theme/palette';

const TAMANO = 30;

/**
 * Ruta /remoto/lectores : la ficha de biblioteca de cada usuario.
 *
 * Sin ficha no se puede pedir prestado: /api/prestamos/mios responde 400. Un
 * usuario tiene como máximo una ficha (id_usuario es único en la tabla).
 * Bloque 12: lista paginada con pull-to-refresh.
 */
export default function LectoresRemotos() {
    const router = useRouter();
    const [borrandoId, setBorrandoId] = useState<number | null>(null);
    const lista = useListaPaginada<LectorDto>(
        (page, size) => lectoresApi.listarPagina(page, size),
        { tamano: TAMANO },
    );

    async function eliminar(lector: LectorDto) {
        setBorrandoId(lector.id);
        try {
            await lectoresApi.eliminar(lector.id);
            await lista.recargar();
        } catch (e) {
            Alert.alert('No se eliminó', e instanceof Error ? e.message : 'Error inesperado');
        } finally {
            setBorrandoId(null);
        }
    }

    function confirmarEliminar(lector: LectorDto) {
        Alert.alert(
            'Eliminar ficha de lector',
            `¿Eliminar la ficha ${lector.nroLector} de ${lector.nombreCompleto ?? 'este usuario'}? Si tiene préstamos, reservas o sanciones, el backend responderá 409.`,
            [
                { text: 'Cancelar', style: 'cancel' },
                { text: 'Eliminar', style: 'destructive', onPress: () => void eliminar(lector) },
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
            <Text style={styles.titulo}>Lectores en PostgreSQL</Text>
            <Text style={styles.ayuda}>
                La ficha es el requisito para pedir prestado. Se crea sobre un usuario
                ya existente y un usuario solo puede tener una.
            </Text>
            <Link href="/remoto/lectores/nuevo" asChild>
                <Pressable style={styles.boton} accessibilityRole="link">
                    <Text style={styles.blanco}>+ Nueva ficha de lector</Text>
                </Pressable>
            </Link>
            <View style={styles.atajos}>
                <Link href="/remoto/usuarios" asChild>
                    <Pressable accessibilityRole="link" style={styles.atajo}>
                        <Text style={styles.atajoTexto}>Usuarios →</Text>
                    </Pressable>
                </Link>
                <Link href="/remoto/roles" asChild>
                    <Pressable accessibilityRole="link" style={styles.atajo}>
                        <Text style={styles.atajoTexto}>Roles →</Text>
                    </Pressable>
                </Link>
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
                vacio="No hay fichas de lector. Crea primero un usuario y después su ficha."
            />
        </View>}
        renderItem={({ item }) => <View style={styles.fila}>
            <Pressable
                style={styles.principal}
                accessibilityRole="button"
                onPress={() => router.push({
                    pathname: '/remoto/lectores/[id]',
                    params: { id: String(item.id) },
                })}
            >
                <Text style={styles.nombre}>{item.nroLector} · {item.nombreCompleto ?? 'Sin usuario'}</Text>
                <Text style={styles.dato}>
                    {item.username ? `@${item.username}` : 'Sin usuario vinculado'} · {item.datosContacto}
                </Text>
                <Text style={styles.dato}>Registro: {item.fechaRegistro} · toca para ver la ficha</Text>
            </Pressable>
            <Pressable
                accessibilityRole="button"
                accessibilityLabel={`Eliminar ficha ${item.nroLector}`}
                disabled={borrandoId === item.id}
                onPress={() => confirmarEliminar(item)}
                style={[styles.eliminar, borrandoId === item.id && styles.deshabilitado]}
            >
                <Text style={styles.eliminarTexto}>
                    {borrandoId === item.id ? '…' : 'Eliminar'}
                </Text>
            </Pressable>
        </View>}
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
    eliminar: { paddingVertical: 8, paddingHorizontal: 6, borderRadius: 8 },
    eliminarTexto: { color: PALETTE.error, fontWeight: '800', fontSize: 12 },
    deshabilitado: { opacity: 0.5 },
});
