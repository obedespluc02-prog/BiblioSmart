import { useState } from 'react';
import { Link, useRouter } from 'expo-router';
import { Alert, FlatList, Pressable, StyleSheet, Text, View } from 'react-native';
import { EstadoLista } from '../../../components/EstadoLista';
import { PieDeLista } from '../../../components/PieDeLista';
import { ReturnButton } from '../../../components/ReturnButton';
import { useListaPaginada } from '../../../hooks/useListaPaginada';
import { autoresApi, type AutorDto } from '../../../infra/http/autoresApi';
import { useAuth } from '../../../state/AuthContext';
import { PALETTE } from '../../../theme/palette';

const TAMANO = 30;

/**
 * Ruta /remoto/autores : CRUD de autores contra GET/POST/PUT/DELETE /api/autores.
 *
 * useListaPaginada recarga al volver de crear o editar (useFocusEffect), así la
 * lista nunca queda desactualizada ni duplicada en el historial (regla del proyecto).
 * Bloque 12: lista paginada con pull-to-refresh.
 */
export default function AutoresRemotos() {
    const router = useRouter();
    const { esPersonal } = useAuth();
    const [borrandoId, setBorrandoId] = useState<number | null>(null);
    const lista = useListaPaginada<AutorDto>(
        (page, size) => autoresApi.listarPagina(page, size),
        { tamano: TAMANO },
    );

    async function eliminar(autor: AutorDto) {
        setBorrandoId(autor.id);
        try {
            await autoresApi.eliminar(autor.id);
            await lista.recargar();
        } catch (e) {
            Alert.alert('No se eliminó', e instanceof Error ? e.message : 'Error inesperado');
        } finally {
            setBorrandoId(null);
        }
    }

    function confirmarEliminar(autor: AutorDto) {
        Alert.alert(
            'Eliminar autor',
            `¿Eliminar «${autor.nombre}» del catálogo?`,
            [
                { text: 'Cancelar', style: 'cancel' },
                { text: 'Eliminar', style: 'destructive', onPress: () => void eliminar(autor) },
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
            <Text style={styles.titulo}>Autores en PostgreSQL</Text>
            <Text style={styles.ayuda}>
                Datos reales de la tabla autor.
                {esPersonal
                    ? ' Como BIBLIOTECARIO o ADMINISTRADOR puedes crear, editar y eliminar.'
                    : ' Tu rol es de consulta: el catálogo lo mantiene el personal de biblioteca.'}
            </Text>
            {esPersonal && <Link href="/remoto/autores/nuevo" asChild>
                <Pressable style={styles.boton} accessibilityRole="link">
                    <Text style={styles.blanco}>+ Nuevo autor</Text>
                </Pressable>
            </Link>}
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
                vacio="No hay autores registrados."
            />
        </View>}
        renderItem={({ item }) => <View style={styles.fila}>
            <Pressable
                style={styles.principal}
                accessibilityRole={esPersonal ? 'button' : 'text'}
                disabled={!esPersonal}
                onPress={() => router.push({
                    pathname: '/remoto/autores/editar/[id]',
                    params: { id: String(item.id) },
                })}
            >
                <Text style={styles.nombre}>{item.nombre}</Text>
                <Text style={styles.dato}>
                    ID en PostgreSQL: {item.id}{esPersonal ? ' · toca para editar' : ''}
                </Text>
            </Pressable>
            {esPersonal && <Pressable
                accessibilityRole="button"
                accessibilityLabel={`Eliminar ${item.nombre}`}
                disabled={borrandoId === item.id}
                onPress={() => confirmarEliminar(item)}
                style={[styles.eliminar, borrandoId === item.id && styles.deshabilitado]}
            >
                <Text style={styles.eliminarTexto}>
                    {borrandoId === item.id ? '…' : 'Eliminar'}
                </Text>
            </Pressable>}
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
        paddingRight: 12,
    },
    principal: { flex: 1, padding: 16 },
    nombre: { fontSize: 17, color: PALETTE.principal, fontWeight: '800', marginBottom: 4 },
    dato: { color: PALETTE.secundario, fontSize: 12 },
    eliminar: { paddingVertical: 8, paddingHorizontal: 10, borderRadius: 8 },
    eliminarTexto: { color: PALETTE.error, fontWeight: '800', fontSize: 12 },
    deshabilitado: { opacity: 0.5 },
});
