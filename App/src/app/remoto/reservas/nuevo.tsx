import { useEffect, useMemo, useState } from 'react';
import { useLocalSearchParams, useRouter } from 'expo-router';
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
import { Boton } from '../../../components/Boton';
import { lectoresApi, type LectorDto } from '../../../infra/http/lectoresApi';
import { librosApi, type LibroDto } from '../../../infra/http/librosApi';
import { reservasApi } from '../../../infra/http/reservasApi';
import { normalizarBusqueda } from '../../../utils/busqueda';
import { leerIdPositivo } from '../../../utils/routeParams';
import { PALETTE } from '../../../theme/palette';

/**
 * Ruta /remoto/reservas/nuevo : reserva a nombre de un lector (personal).
 *
 *   POST /api/reservas { idLector, idLibro } -> 201
 *
 * Es el camino del bibliotecario. El lector reserva desde la ficha del libro con
 * /api/reservas/mias, donde el id sale del token. Aquí se eligen las dos partes.
 * Acepta `?idLibro=N` para llegar desde la ficha del libro ya elegido.
 */
export default function NuevaReservaRemota() {
    const { idLibro } = useLocalSearchParams<{ idLibro?: string }>();
    const router = useRouter();
    const libroPreelegido = leerIdPositivo(idLibro);

    const [lectores, setLectores] = useState<LectorDto[]>([]);
    const [libros, setLibros] = useState<LibroDto[]>([]);
    const [busquedaLector, setBusquedaLector] = useState('');
    const [busquedaLibro, setBusquedaLibro] = useState('');
    const [idLector, setIdLector] = useState<number | null>(null);
    const [idLibroElegido, setIdLibroElegido] = useState<number | null>(libroPreelegido);
    const [cargando, setCargando] = useState(true);
    const [guardando, setGuardando] = useState(false);
    const [error, setError] = useState('');

    useEffect(() => {
        let activo = true;
        Promise.all([lectoresApi.listar(), librosApi.listar()])
            .then(([listaLectores, listaLibros]) => {
                if (!activo) return;
                setLectores(listaLectores);
                setLibros(listaLibros);
            })
            .catch(e => {
                if (activo) setError(e instanceof Error ? e.message : 'Error inesperado');
            })
            .finally(() => { if (activo) setCargando(false); });
        return () => { activo = false; };
    }, []);

    const lectoresFiltrados = useMemo(() => {
        const terminos = normalizarBusqueda(busquedaLector).split(/\s+/).filter(Boolean);
        if (terminos.length === 0) return lectores;
        return lectores.filter(lector => {
            const texto = normalizarBusqueda(
                `${lector.nroLector} ${lector.nombreCompleto ?? ''} ${lector.username ?? ''}`,
            );
            return terminos.every(termino => texto.includes(termino));
        });
    }, [lectores, busquedaLector]);

    const librosFiltrados = useMemo(() => {
        const terminos = normalizarBusqueda(busquedaLibro).split(/\s+/).filter(Boolean);
        if (terminos.length === 0) return libros;
        return libros.filter(libro => {
            const texto = normalizarBusqueda(`${libro.titulo} ${libro.editorial} ${libro.isbn}`);
            return terminos.every(termino => texto.includes(termino));
        });
    }, [libros, busquedaLibro]);

    const libro = libros.find(item => Number(item.id) === idLibroElegido) ?? null;

    async function guardar() {
        if (guardando) return;
        if (idLector === null) {
            Alert.alert('Falta el lector', 'Elige el lector que hará la reserva.');
            return;
        }
        if (idLibroElegido === null) {
            Alert.alert('Falta el libro', 'Elige el libro que se reserva.');
            return;
        }
        setGuardando(true);
        try {
            const reserva = await reservasApi.crear(idLector, idLibroElegido);
            Alert.alert(
                'Reserva creada',
                `${reserva.nroLector} reservó «${reserva.tituloLibro}». Retiro hasta ${reserva.fechaLimiteRetiro}.`,
            );
            // Alta -> lista (regla del proyecto).
            if (router.canGoBack()) router.back();
            else router.replace('/remoto/reservas');
        } catch (e) {
            Alert.alert('No se creó la reserva', e instanceof Error ? e.message : 'Error inesperado');
        } finally {
            setGuardando(false);
        }
    }

    if (cargando) {
        return <View style={styles.centro}>
            <ActivityIndicator size="large" color={PALETTE.acento} />
        </View>;
    }

    return <ScrollView contentContainerStyle={styles.contenido} keyboardShouldPersistTaps="handled">
        {!!error && <Text accessibilityRole="alert" style={styles.error}>{error}</Text>}

        <Text style={styles.etiqueta}>LECTOR</Text>
        <TextInput
            accessibilityLabel="Buscar lector por número o nombre"
            placeholder="Buscar por LEC-001 o nombre"
            placeholderTextColor={PALETTE.secundario}
            value={busquedaLector}
            onChangeText={setBusquedaLector}
            autoCapitalize="none"
            autoCorrect={false}
            style={styles.entrada}
        />
        {lectoresFiltrados.length === 0 && <Text style={styles.vacio}>
            Ningún lector coincide. Si no hay fichas, créalas en «Lectores».
        </Text>}
        {lectoresFiltrados.map(lector => {
            const elegido = idLector === lector.id;
            return <Pressable
                key={lector.id}
                accessibilityRole="radio"
                accessibilityState={{ selected: elegido }}
                onPress={() => setIdLector(lector.id)}
                style={[styles.opcion, elegido && styles.opcionElegida]}
            >
                <Text style={[styles.opcionTitulo, elegido && styles.opcionTituloElegida]}>
                    {lector.nroLector}
                </Text>
                <Text style={styles.opcionDato}>
                    {lector.nombreCompleto ?? 'Sin nombre'} · @{lector.username ?? 'sin usuario'}
                </Text>
            </Pressable>;
        })}

        <Text style={styles.etiqueta}>LIBRO</Text>
        {libro
            ? <View style={styles.libroFijo}>
                <Text style={styles.opcionTitulo}>{libro.titulo}</Text>
                <Text style={styles.opcionDato}>{libro.editorial} · ISBN {libro.isbn}</Text>
                <Pressable
                    accessibilityRole="button"
                    onPress={() => setIdLibroElegido(null)}
                    style={styles.cambiar}
                >
                    <Text style={styles.cambiarTexto}>Elegir otro libro</Text>
                </Pressable>
            </View>
            : <>
                <TextInput
                    accessibilityLabel="Buscar libro por título, editorial o ISBN"
                    placeholder="Buscar por título, editorial o ISBN"
                    placeholderTextColor={PALETTE.secundario}
                    value={busquedaLibro}
                    onChangeText={setBusquedaLibro}
                    autoCapitalize="none"
                    autoCorrect={false}
                    style={styles.entrada}
                />
                {librosFiltrados.length === 0 && <Text style={styles.vacio}>
                    Ningún libro coincide con «{busquedaLibro.trim()}».
                </Text>}
                {librosFiltrados.map(item => {
                    const elegido = idLibroElegido === Number(item.id);
                    return <Pressable
                        key={item.id}
                        accessibilityRole="radio"
                        accessibilityState={{ selected: elegido }}
                        onPress={() => setIdLibroElegido(Number(item.id))}
                        style={[styles.opcion, elegido && styles.opcionElegida]}
                    >
                        <Text style={[styles.opcionTitulo, elegido && styles.opcionTituloElegida]}>
                            {item.titulo}
                        </Text>
                        <Text style={styles.opcionDato}>{item.editorial} · ISBN {item.isbn}</Text>
                    </Pressable>;
                })}
            </>}

        <Boton
            titulo="Crear reserva en PostgreSQL"
            cargando={guardando}
            textoCargando="Guardando…"
            onPress={() => void guardar()}
            estilo={styles.boton}
        />

        <Text style={styles.ayuda}>
            La reserva queda ACTIVA con una fecha límite de retiro. Si el ejemplar se
            devuelve mientras la reserva sigue vigente, pasa a PRIORIZADA. El backend
            rechaza reservas duplicadas o de lectores sin ficha con un mensaje 400.
        </Text>
    </ScrollView>;
}

const styles = StyleSheet.create({
    contenido: { padding: 18, paddingBottom: 55 },
    centro: { flex: 1, justifyContent: 'center', alignItems: 'center' },
    etiqueta: { fontWeight: '800', color: PALETTE.principal, marginTop: 18, marginBottom: 8 },
    entrada: {
        backgroundColor: PALETTE.superficie,
        padding: 13,
        borderWidth: 1,
        borderColor: PALETTE.borde,
        borderRadius: 10,
        color: PALETTE.principal,
    },
    opcion: {
        backgroundColor: PALETTE.superficie,
        borderWidth: 1,
        borderColor: PALETTE.borde,
        borderRadius: 10,
        padding: 12,
        marginTop: 8,
    },
    opcionElegida: { borderColor: PALETTE.acento, backgroundColor: PALETTE.acentoClaro },
    opcionTitulo: { color: PALETTE.principal, fontWeight: '800' },
    opcionTituloElegida: { color: PALETTE.acento },
    opcionDato: { color: PALETTE.secundario, fontSize: 12, marginTop: 3 },
    libroFijo: {
        backgroundColor: PALETTE.superficie,
        borderWidth: 1,
        borderColor: PALETTE.acento,
        borderRadius: 10,
        padding: 12,
    },
    cambiar: { marginTop: 10, alignSelf: 'flex-start' },
    cambiarTexto: { color: PALETTE.acento, fontWeight: '800', fontSize: 12 },
    vacio: { color: PALETTE.secundario, marginTop: 8 },
    error: { color: PALETTE.error, marginVertical: 8 },
    // El aspecto lo aporta <Boton>; aquí solo la separación superior.
    boton: { marginTop: 26 },
    ayuda: { marginTop: 16, color: PALETTE.secundario, lineHeight: 21 },
});
