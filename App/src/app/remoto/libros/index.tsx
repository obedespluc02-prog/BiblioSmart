import { useCallback, useState } from 'react';
import { Link, useRouter } from 'expo-router';
import {
    FlatList,
    Pressable,
    StyleSheet,
    Text,
    TextInput,
    View,
} from 'react-native';
import { EstadoLista } from '../../../components/EstadoLista';
import { FotoLibro } from '../../../components/FotoLibro';
import { PieDeLista } from '../../../components/PieDeLista';
import { ReturnButton } from '../../../components/ReturnButton';
import { useListaPaginada } from '../../../hooks/useListaPaginada';
import { useTextoDebounced } from '../../../hooks/useTextoDebounced';
import { librosApi, type LibroDto } from '../../../infra/http/librosApi';
import { useAuth } from '../../../state/AuthContext';
import { PALETTE } from '../../../theme/palette';

const TAMANO = 20;

/**
 * Ruta /remoto/libros : lista REAL y paginada de GET /api/libros.
 *
 * Bloque 12:
 *   - pide páginas de 20 y muestra «Mostrando X de Y» con el total real;
 *   - la búsqueda se resuelve en el SERVIDOR (GET /libros/buscar), así no se
 *     limita a los libros ya descargados;
 *   - se puede refrescar deslizando hacia abajo.
 * Bloque 13: cada fila muestra la portada (GET /libros/{id}/foto) con caché.
 */
export default function LibrosRemotos() {
    const router = useRouter();
    const { esPersonal } = useAuth();
    const [consulta, setConsulta] = useState('');
    const [soloDisponibles, setSoloDisponibles] = useState(false);
    const texto = useTextoDebounced(consulta.trim());

    const cargar = useCallback(
        (page: number, size: number) => texto
            ? librosApi.buscarPagina(texto, page, size, soloDisponibles)
            : librosApi.listarPagina(page, size, soloDisponibles),
        [texto, soloDisponibles],
    );

    const lista = useListaPaginada<LibroDto>(cargar, {
        tamano: TAMANO,
        clave: `${texto}|${soloDisponibles}`,
    });

    return <FlatList
        contentContainerStyle={styles.contenido}
        data={lista.items}
        keyExtractor={item => item.id}
        keyboardShouldPersistTaps="handled"
        refreshing={lista.refrescando}
        onRefresh={() => void lista.recargar()}
        ListHeaderComponent={<View>
            <ReturnButton destinoSiNoHayHistorial="/remoto" />
            <Text style={styles.titulo}>
                {esPersonal ? 'Libros en PostgreSQL' : 'Catálogo de libros'}
            </Text>
            <Text style={styles.ayuda}>
                {esPersonal
                    ? 'Datos paginados de GET /api/libros. Cada libro pertenece a una editorial (relación 1:N real).'
                    : 'Consulta los títulos de la biblioteca y su editorial. Las altas y cambios los hace el personal.'}
            </Text>
            {esPersonal && <Link href="/remoto/libros/nuevo" asChild>
                <Pressable style={styles.boton} accessibilityRole="link">
                    <Text style={styles.blanco}>+ Crear libro REMOTO</Text>
                </Pressable>
            </Link>}

            <Text style={styles.etiquetaBusqueda}>BUSCAR EN EL SERVIDOR</Text>
            <View style={styles.filaBusqueda}>
                <TextInput
                    accessibilityLabel="Buscar libros por título, autor, categoría, editorial o ISBN"
                    placeholder="Título, autor, categoría, editorial o ISBN"
                    placeholderTextColor={PALETTE.secundario}
                    value={consulta}
                    onChangeText={setConsulta}
                    autoCapitalize="none"
                    autoCorrect={false}
                    style={styles.entradaBusqueda}
                />
                {consulta.length > 0 && <Pressable
                    accessibilityRole="button"
                    accessibilityLabel="Limpiar búsqueda"
                    onPress={() => setConsulta('')}
                    style={styles.limpiar}
                >
                    <Text style={styles.limpiarTexto}>✕</Text>
                </Pressable>}
            </View>
            {texto.length > 0 && <Text style={styles.resultado}>
                Resultados para «{texto}»: {lista.total}.
            </Text>}

            <Pressable
                accessibilityRole="switch"
                accessibilityState={{ checked: soloDisponibles }}
                onPress={() => setSoloDisponibles(actual => !actual)}
                style={[styles.filtro, soloDisponibles && styles.filtroActivo]}
            >
                <Text style={[styles.filtroTexto, soloDisponibles && styles.filtroTextoActivo]}>
                    {soloDisponibles ? '✓ Solo con ejemplares disponibles' : 'Solo con ejemplares disponibles'}
                </Text>
            </Pressable>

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
                vacio={texto.length > 0
                    ? `Ningún libro coincide con «${texto}». Prueba con otra palabra o revisa las tildes.`
                    : 'No existen libros en la base de datos.'}
            />
        </View>}
        renderItem={({ item }) => <Pressable
            style={styles.tarjeta}
            accessibilityRole="button"
            onPress={() => router.push({ pathname: '/remoto/libros/[id]', params: { id: item.id } })}
        >
            <FotoLibro idLibro={item.id} titulo={item.titulo} foto={item.foto} alto={76} />
            <View style={styles.info}>
                <Text style={styles.nombre}>{item.titulo}</Text>
                <Text style={styles.dato}>{item.categoria} · {item.anioPublicacion}</Text>
                <Text style={styles.dato}>Editorial: {item.editorial}</Text>
                <Text style={styles.dato}>
                    Autores: {item.autores.length > 0 ? item.autores.join(', ') : 'Sin autor asignado'}
                </Text>
                <Text style={styles.dato}>
                    ISBN: {item.isbn}{esPersonal ? ` · ID en PostgreSQL: ${item.id}` : ''}
                </Text>
                <Text style={[styles.disponibilidad,
                    item.ejemplaresDisponibles > 0 ? styles.disponible : styles.agotado]}>
                    {item.ejemplaresDisponibles > 0
                        ? `${item.ejemplaresDisponibles} ejemplar(es) disponible(s)`
                        : 'Sin ejemplares disponibles ahora'}
                </Text>
            </View>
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
    etiquetaBusqueda: {
        fontWeight: '800',
        color: PALETTE.principal,
        marginTop: 18,
        marginBottom: 8,
        fontSize: 12,
    },
    filaBusqueda: { flexDirection: 'row', alignItems: 'center' },
    entradaBusqueda: {
        flex: 1,
        backgroundColor: PALETTE.superficie,
        borderWidth: 1,
        borderColor: PALETTE.borde,
        borderRadius: 10,
        padding: 12,
        color: PALETTE.principal,
    },
    limpiar: {
        marginLeft: 8,
        width: 40,
        height: 40,
        borderRadius: 10,
        backgroundColor: PALETTE.acentoClaro,
        alignItems: 'center',
        justifyContent: 'center',
    },
    limpiarTexto: { color: PALETTE.principal, fontWeight: '800' },
    resultado: { color: PALETTE.acento, fontWeight: '700', marginTop: 8, fontSize: 12 },
    filtro: {
        marginTop: 10,
        padding: 12,
        borderRadius: 10,
        borderWidth: 1,
        borderColor: PALETTE.borde,
        backgroundColor: PALETTE.superficie,
    },
    filtroActivo: { backgroundColor: PALETTE.acentoClaro, borderColor: PALETTE.acento },
    filtroTexto: { color: PALETTE.principal, fontWeight: '700', textAlign: 'center' },
    filtroTextoActivo: { color: PALETTE.acento },
    disponibilidad: { fontSize: 12, fontWeight: '800', marginTop: 6 },
    disponible: { color: PALETTE.acento },
    agotado: { color: PALETTE.error },
    secundario: { marginVertical: 12, alignSelf: 'flex-start', paddingVertical: 4 },
    boton: { backgroundColor: PALETTE.acento, borderRadius: 12, padding: 15, marginTop: 15 },
    blanco: { color: PALETTE.superficie, fontWeight: '800', textAlign: 'center' },
    recargar: { color: PALETTE.acento, fontWeight: '800' },
    tarjeta: {
        flexDirection: 'row',
        backgroundColor: PALETTE.superficie,
        borderWidth: 1,
        borderColor: PALETTE.borde,
        padding: 14,
        marginVertical: 6,
        borderRadius: 12,
        gap: 12,
    },
    info: { flex: 1 },
    nombre: { fontSize: 17, color: PALETTE.principal, fontWeight: '800', marginBottom: 6 },
    dato: { color: PALETTE.secundario, lineHeight: 20 },
});
