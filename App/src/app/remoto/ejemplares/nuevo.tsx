import { useEffect, useMemo, useState } from 'react';
import { useRouter } from 'expo-router';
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
import { ejemplaresApi } from '../../../infra/http/ejemplaresApi';
import { librosApi, type LibroDto } from '../../../infra/http/librosApi';
import {
    validarEjemplar,
    type EjemplarFormErrores,
} from '../../../domain/validaciones';
import {
    PREFIJO_EJEMPLAR,
    conPrefijo,
    siguienteNumero,
    sinPrefijo,
} from '../../../utils/codigos';
import { PALETTE } from '../../../theme/palette';

/**
 * Ruta /remoto/ejemplares/nuevo : POST real a /api/ejemplares.
 *
 * El backend crea el ejemplar siempre en estado DISPONIBLE y asigna el id:
 * la app solo envía el código y el libro al que pertenece.
 */
export default function NuevoEjemplarRemoto() {
    const router = useRouter();
    const [libros, setLibros] = useState<LibroDto[]>([]);
    const [codigo, setCodigo] = useState('');
    const [idLibro, setIdLibro] = useState<number | null>(null);
    const [errores, setErrores] = useState<EjemplarFormErrores>({});
    const [cargando, setCargando] = useState(true);
    const [guardando, setGuardando] = useState(false);
    const [error, setError] = useState('');

    useEffect(() => {
        let activo = true;
        Promise.all([librosApi.listar(), ejemplaresApi.listar()])
            .then(([librosRemotos, ejemplaresExistentes]) => {
                if (!activo) return;
                setLibros(librosRemotos);
                // El prefijo lo pone la app; solo se sugiere el siguiente número libre.
                const siguiente = siguienteNumero(
                    ejemplaresExistentes.map(ejemplar => ejemplar.codigo),
                    PREFIJO_EJEMPLAR,
                );
                setCodigo(conPrefijo(siguiente, PREFIJO_EJEMPLAR));
            })
            .catch(e => { if (activo) setError(e instanceof Error ? e.message : 'Error inesperado'); })
            .finally(() => { if (activo) setCargando(false); });
        return () => { activo = false; };
    }, []);

    const idsLibros = useMemo(() => libros.map(libro => Number(libro.id)), [libros]);

    async function guardar() {
        if (guardando) return;
        const encontrados = validarEjemplar({ codigo, idLibro }, idsLibros);
        setErrores(encontrados);
        if (Object.keys(encontrados).length > 0 || idLibro === null) return;

        setGuardando(true);
        try {
            await ejemplaresApi.crear(codigo.trim(), idLibro);
            // Alta -> lista, sin duplicarla en el historial (regla del proyecto).
            if (router.canGoBack()) router.back();
            else router.replace('/remoto/ejemplares');
        } catch (e) {
            Alert.alert('No se guardó', e instanceof Error ? e.message : 'Error inesperado');
        } finally {
            setGuardando(false);
        }
    }

    if (cargando) {
        return <View style={styles.centro}><ActivityIndicator size="large" color={PALETTE.acento} /></View>;
    }

    return <ScrollView contentContainerStyle={styles.contenido} keyboardShouldPersistTaps="handled">
        {!!error && <Text accessibilityRole="alert" style={styles.error}>{error}</Text>}

        <Text style={styles.etiqueta}>CÓDIGO DEL EJEMPLAR</Text>
        <View style={styles.filaCodigo}>
            <Text style={styles.prefijo}>{PREFIJO_EJEMPLAR}</Text>
            <TextInput
                accessibilityLabel="Número del ejemplar (el prefijo EJ- ya está puesto)"
                placeholder="001"
                value={sinPrefijo(codigo, PREFIJO_EJEMPLAR)}
                onChangeText={texto => setCodigo(conPrefijo(texto, PREFIJO_EJEMPLAR))}
                keyboardType="number-pad"
                maxLength={20 - PREFIJO_EJEMPLAR.length}
                style={styles.entradaSufijo}
            />
        </View>
        {errores.codigo && <Text accessibilityRole="alert" style={styles.errorCampo}>{errores.codigo}</Text>}

        <Text style={styles.etiqueta}>LIBRO AL QUE PERTENECE</Text>
        {libros.length === 0 && (
            <Text style={styles.vacio}>No hay libros. Crea un libro antes de añadir ejemplares.</Text>
        )}
        {libros.map(libro => {
            const numero = Number(libro.id);
            const elegido = idLibro === numero;
            return <Pressable
                key={libro.id}
                accessibilityRole="radio"
                accessibilityState={{ selected: elegido }}
                onPress={() => setIdLibro(numero)}
                style={[styles.opcion, elegido && styles.opcionElegida]}
            >
                <Text style={[styles.opcionTitulo, elegido && styles.opcionTituloElegida]}>
                    {libro.titulo}
                </Text>
                <Text style={styles.opcionDato}>{libro.editorial} · #{libro.id}</Text>
            </Pressable>;
        })}
        {errores.idLibro && <Text accessibilityRole="alert" style={styles.errorCampo}>{errores.idLibro}</Text>}

        <Boton
            titulo="Guardar en PostgreSQL"
            cargando={guardando}
            textoCargando="Guardando…"
            disabled={libros.length === 0}
            onPress={() => void guardar()}
            estilo={styles.boton}
        />

        <Text style={styles.ayuda}>
            El prefijo EJ- ya viene puesto y el número se sugiere con el siguiente
            libre. El ejemplar nace en estado DISPONIBLE; para prestarlo hace falta un
            lector con ficha y un préstamo ACTIVO.
        </Text>
    </ScrollView>;
}

const styles = StyleSheet.create({
    contenido: { padding: 18, paddingBottom: 55 },
    centro: { flex: 1, justifyContent: 'center', alignItems: 'center' },
    etiqueta: { fontWeight: '800', color: PALETTE.principal, marginTop: 18, marginBottom: 8 },
    filaCodigo: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: PALETTE.superficie,
        borderWidth: 1,
        borderColor: PALETTE.borde,
        borderRadius: 10,
        paddingLeft: 12,
    },
    prefijo: {
        color: PALETTE.principal,
        fontWeight: '800',
        fontSize: 15,
        letterSpacing: 1,
    },
    entradaSufijo: {
        flex: 1,
        padding: 13,
        color: PALETTE.principal,
        fontSize: 15,
    },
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
        marginBottom: 8,
    },
    opcionElegida: { borderColor: PALETTE.acento, backgroundColor: PALETTE.acentoClaro },
    opcionTitulo: { color: PALETTE.principal, fontWeight: '700' },
    opcionTituloElegida: { color: PALETTE.acento },
    opcionDato: { color: PALETTE.secundario, fontSize: 12, marginTop: 4 },
    // El aspecto lo aporta <Boton>; aquí solo la separación superior.
    boton: { marginTop: 22 },
    error: { color: PALETTE.error, marginVertical: 8 },
    errorCampo: { color: PALETTE.error, marginTop: 5, fontSize: 13 },
    vacio: { color: PALETTE.secundario, marginBottom: 10 },
    ayuda: { marginTop: 15, color: PALETTE.secundario, lineHeight: 21 },
});
