import { useCallback, useState } from 'react';
import { Link, useRouter } from 'expo-router';
import { FlatList, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { EstadoLista } from '../../../components/EstadoLista';
import { PieDeLista } from '../../../components/PieDeLista';
import { ReturnButton } from '../../../components/ReturnButton';
import { useListaPaginada } from '../../../hooks/useListaPaginada';
import { useTextoDebounced } from '../../../hooks/useTextoDebounced';
import {
    ESTADOS_EJEMPLAR,
    ejemplaresApi,
    type EjemplarDto,
    type EstadoEjemplar,
} from '../../../infra/http/ejemplaresApi';
import { useAuth } from '../../../state/AuthContext';
import { PALETTE } from '../../../theme/palette';

const TAMANO = 30;

/**
 * Ruta /remoto/ejemplares : lista REAL y paginada de GET /api/ejemplares.
 *
 * Un ejemplar es el volumen físico: el libro es el título y el ejemplar es lo que
 * se presta. El estado lo calcula el backend al prestar y devolver.
 */
const COLOR_ESTADO: Record<EstadoEjemplar, string> = {
    DISPONIBLE: PALETTE.acento,
    PRESTADO: PALETTE.inactivo,
    RESERVADO: PALETTE.principal,
    REPARACION: PALETTE.secundario,
    PERDIDO: PALETTE.error,
    BAJA: PALETTE.error,
};

export default function EjemplaresRemotos() {
    const router = useRouter();
    const { esPersonal } = useAuth();
    const [filtroEstado, setFiltroEstado] = useState<EstadoEjemplar | ''>('');
    const [consulta, setConsulta] = useState('');
    const texto = useTextoDebounced(consulta.trim());
    const cargar = useCallback(
        (page: number, size: number) => ejemplaresApi.listarPagina(page, size, {
            estado: filtroEstado,
            texto,
        }),
        [filtroEstado, texto],
    );
    const lista = useListaPaginada<EjemplarDto>(
        cargar,
        { tamano: TAMANO, clave: `${filtroEstado}|${texto}` },
    );

    return <FlatList
        contentContainerStyle={styles.contenido}
        data={lista.items}
        keyExtractor={item => String(item.id)}
        refreshing={lista.refrescando}
        onRefresh={() => void lista.recargar()}
        ListHeaderComponent={<View>
            <ReturnButton destinoSiNoHayHistorial="/remoto" />
            <Text style={styles.titulo}>Ejemplares en PostgreSQL</Text>
            <Text style={styles.ayuda}>
                Cada fila es un volumen físico con su código.
                {esPersonal
                    ? ' Toca uno para cambiar su estado (reparación, pérdida, baja…) o eliminarlo.'
                    : ' Toca uno para consultar su estado; el cambio de estado lo hace el personal.'}
            </Text>
            {esPersonal && <Link href="/remoto/ejemplares/nuevo" asChild>
                <Pressable style={styles.boton} accessibilityRole="link">
                    <Text style={styles.blanco}>+ Nuevo ejemplar</Text>
                </Pressable>
            </Link>}
            <Pressable
                accessibilityRole="button"
                onPress={() => void lista.recargar()}
                style={styles.secundario}
            >
                <Text style={styles.recargar}>Recargar ↻ lista</Text>
            </Pressable>

            <Text style={styles.etiqueta}>FILTRAR EN EL SERVIDOR</Text>
            <View style={styles.chips}>
                <Pressable
                    accessibilityRole="radio"
                    accessibilityState={{ selected: filtroEstado === '' }}
                    onPress={() => setFiltroEstado('')}
                    style={[styles.chip, filtroEstado === '' && styles.chipElegido]}
                >
                    <Text style={[styles.chipTexto, filtroEstado === '' && styles.chipTextoElegido]}>
                        Todos
                    </Text>
                </Pressable>
            </View>
            <View style={styles.chips}>
                {ESTADOS_EJEMPLAR.map(estado => {
                    const elegido = filtroEstado === estado;
                    return <Pressable
                        key={estado}
                        accessibilityRole="radio"
                        accessibilityState={{ selected: elegido }}
                        onPress={() => setFiltroEstado(estado)}
                        style={[styles.chip, elegido && styles.chipElegido]}
                    >
                        <Text style={[styles.chipTexto, elegido && styles.chipTextoElegido]}>
                            {estado}
                        </Text>
                    </Pressable>;
                })}
            </View>
            <TextInput
                accessibilityLabel="Filtrar ejemplares por código o título"
                placeholder="Código (EJ-001) o título del libro"
                placeholderTextColor={PALETTE.secundario}
                value={consulta}
                onChangeText={setConsulta}
                autoCapitalize="none"
                autoCorrect={false}
                style={styles.entrada}
            />

            <EstadoLista
                cargando={lista.cargando}
                error={lista.error}
                hayDatos={lista.items.length > 0}
                onReintentar={() => void lista.recargar()}
                vacio={filtroEstado || texto
                    ? 'Ningún ejemplar coincide con el filtro.'
                    : 'No hay ejemplares registrados.'}
            />
        </View>}
        renderItem={({ item }) => <Pressable
            style={styles.tarjeta}
            accessibilityRole="button"
            onPress={() => router.push({
                pathname: '/remoto/ejemplares/[id]',
                params: { id: String(item.id) },
            })}
        >
            <View style={styles.cabecera}>
                <Text style={styles.codigo}>{item.codigo}</Text>
                <View style={[styles.insignia, { borderColor: COLOR_ESTADO[item.estado] }]}>
                    <Text style={[styles.insigniaTexto, { color: COLOR_ESTADO[item.estado] }]}>
                        {item.estado}
                    </Text>
                </View>
            </View>
            <Text style={styles.libro}>{item.tituloLibro}</Text>
            <Text style={styles.dato}>ID: {item.id} · libro #{item.idLibro}</Text>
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
    boton: { backgroundColor: PALETTE.acento, borderRadius: 12, padding: 15, marginTop: 15 },
    blanco: { color: PALETTE.superficie, fontWeight: '800', textAlign: 'center' },
    secundario: { marginVertical: 12, alignSelf: 'flex-start', paddingVertical: 4 },
    recargar: { color: PALETTE.acento, fontWeight: '800' },
    etiqueta: {
        fontWeight: '800',
        color: PALETTE.principal,
        marginTop: 16,
        marginBottom: 8,
        fontSize: 12,
    },
    chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 7, marginBottom: 8 },
    chip: {
        paddingVertical: 7,
        paddingHorizontal: 11,
        borderRadius: 999,
        borderWidth: 1,
        borderColor: PALETTE.borde,
        backgroundColor: PALETTE.superficie,
    },
    chipElegido: { backgroundColor: PALETTE.acentoClaro, borderColor: PALETTE.acento },
    chipTexto: { color: PALETTE.principal, fontWeight: '700', fontSize: 11 },
    chipTextoElegido: { color: PALETTE.acento, fontWeight: '800' },
    entrada: {
        backgroundColor: PALETTE.superficie,
        padding: 12,
        borderWidth: 1,
        borderColor: PALETTE.borde,
        borderRadius: 10,
        color: PALETTE.principal,
    },
    tarjeta: {
        backgroundColor: PALETTE.superficie,
        borderWidth: 1,
        borderColor: PALETTE.borde,
        borderRadius: 12,
        padding: 16,
        marginVertical: 6,
    },
    cabecera: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
    codigo: { fontSize: 17, fontWeight: '800', color: PALETTE.principal },
    insignia: { borderWidth: 1, borderRadius: 999, paddingHorizontal: 10, paddingVertical: 3 },
    insigniaTexto: { fontSize: 11, fontWeight: '800' },
    libro: { color: PALETTE.secundario, marginTop: 6 },
    dato: { color: PALETTE.secundario, fontSize: 12, marginTop: 6 },
});
