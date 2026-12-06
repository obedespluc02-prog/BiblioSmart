import { Link, useRouter } from 'expo-router';
import { FlatList, Pressable, StyleSheet, Text, View } from 'react-native';
import { EstadoLista } from '../../../components/EstadoLista';
import { PieDeLista } from '../../../components/PieDeLista';
import { ReturnButton } from '../../../components/ReturnButton';
import { useListaPaginada } from '../../../hooks/useListaPaginada';
import { editorialesApi, type EditorialDto } from '../../../infra/http/editorialesApi';
import { useAuth } from '../../../state/AuthContext';
import { PALETTE } from '../../../theme/palette';

const TAMANO = 30;

/**
 * Ruta /remoto/editoriales : lista REAL desde GET /api/editoriales.
 * useListaPaginada recarga al volver de crear/editar/eliminar, sin estado duplicado.
 * Bloque 12: página real con X-Total-Count y pull-to-refresh.
 */
export default function EditorialesRemotas() {
    const router = useRouter();
    const { esPersonal } = useAuth();
    const lista = useListaPaginada<EditorialDto>(
        (page, size) => editorialesApi.listarPagina(page, size),
        { tamano: TAMANO },
    );

    return <FlatList
        contentContainerStyle={styles.contenido}
        data={lista.items}
        keyExtractor={item => String(item.id)}
        refreshing={lista.refrescando}
        onRefresh={() => void lista.recargar()}
        ListHeaderComponent={<View>
            <ReturnButton destinoSiNoHayHistorial="/remoto" />
            <Text style={styles.titulo}>Editoriales en PostgreSQL</Text>
            <Text style={styles.ayuda}>
                Datos leídos con GET /api/editoriales. Esta lista NO usa datos de ejemplo:
                cada fila sale de la tabla editorial.
                {!esPersonal ? ' Tu rol es de consulta: la alta de editoriales la hace el personal.' : ''}
            </Text>
            {esPersonal && <Link href="/remoto/editoriales/nuevo" asChild>
                <Pressable style={styles.boton} accessibilityRole="link">
                    <Text style={styles.blanco}>+ Nueva editorial REMOTA</Text>
                </Pressable>
            </Link>}
            <Pressable accessibilityRole="button" onPress={() => void lista.recargar()} style={styles.secundario}>
                <Text style={styles.recargar}>Recargar ↻ lista</Text>
            </Pressable>
            <EstadoLista
                cargando={lista.cargando}
                error={lista.error}
                hayDatos={lista.items.length > 0}
                onReintentar={() => void lista.recargar()}
                vacio="No existen editoriales en la base de datos."
            />
        </View>}
        renderItem={({ item }) => <Pressable
            style={styles.tarjeta}
            accessibilityRole="button"
            onPress={() => router.push({ pathname: '/remoto/editoriales/[id]', params: { id: String(item.id) } })}
        >
            <Text style={styles.nombre}>{item.nombre}</Text>
            <Text style={styles.dato}>ID en PostgreSQL: {item.id}</Text>
        </Pressable>}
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
    secundario: { marginVertical: 12, alignSelf: 'flex-start', paddingVertical: 4 },
    boton: { backgroundColor: PALETTE.acento, borderRadius: 12, padding: 15, marginTop: 15 },
    blanco: { color: PALETTE.superficie, fontWeight: '800', textAlign: 'center' },
    recargar: { color: PALETTE.acento, fontWeight: '800' },
    tarjeta: {
        backgroundColor: PALETTE.superficie,
        borderWidth: 1,
        borderColor: PALETTE.borde,
        padding: 16,
        marginVertical: 6,
        borderRadius: 12,
    },
    nombre: { fontSize: 17, color: PALETTE.principal, fontWeight: '800', marginBottom: 6 },
    dato: { color: PALETTE.secundario },
});
