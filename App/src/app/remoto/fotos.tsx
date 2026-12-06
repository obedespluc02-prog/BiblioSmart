import { useCallback, useState } from 'react';
import { useFocusEffect } from 'expo-router';
import * as ImagePicker from 'expo-image-picker';
import {
    ActivityIndicator,
    Alert,
    Image,
    Pressable,
    ScrollView,
    StyleSheet,
    Text,
    View,
} from 'react-native';
import { Boton } from '../../components/Boton';
import { ReturnButton } from '../../components/ReturnButton';
import { enviarFotoLibro } from '../../infra/http/fotosApi';
import { librosApi, type LibroDto } from '../../infra/http/librosApi';
import { PALETTE } from '../../theme/palette';

type Origen = 'camara' | 'galeria';

/**
 * El asset puede no traer mimeType; en ese caso se deduce de la extensión.
 * Se evita etiquetar un PNG como JPEG: el backend valida los magic bytes.
 */
function mimeDe(asset: ImagePicker.ImagePickerAsset): string {
    if (asset.mimeType === 'image/png' || asset.mimeType === 'image/jpeg') return asset.mimeType;
    const extension = asset.uri.split('?')[0].split('.').pop()?.toLowerCase();
    return extension === 'png' ? 'image/png' : 'image/jpeg';
}

/** El backend acepta máximo 4 MB; se avisa antes de enviar para que la prueba P06 sea clara. */
const MAX_BYTES = 4 * 1024 * 1024;

function tamanoLegible(bytes?: number): string {
    if (!bytes || bytes <= 0) return 'tamaño desconocido';
    if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

/**
 * Ruta /remoto/fotos (Guía 13).
 * - Lista los libros REALES de PostgreSQL y asocia la foto por ID.
 * - Galería: selector del sistema (no exige acceso total a las fotos).
 * - Cámara: permiso solicitado en el momento de uso; si se deniega, la app sigue.
 * - La vista previa es LOCAL hasta pulsar «Subir imagen».
 */
export default function FotosLibro() {
    const [libros, setLibros] = useState<LibroDto[]>([]);
    const [cargando, setCargando] = useState(true);
    const [error, setError] = useState('');
    const [id, setId] = useState<string | null>(null);
    const [imagen, setImagen] = useState<ImagePicker.ImagePickerAsset | null>(null);
    const [estado, setEstado] = useState('Selecciona un libro y una imagen.');
    const [subiendo, setSubiendo] = useState(false);

    const cargar = useCallback(async () => {
        setCargando(true);
        setError('');
        try {
            setLibros(await librosApi.listar());
        } catch (e) {
            setError(e instanceof Error ? e.message : 'No se pudieron cargar los libros.');
        } finally {
            setCargando(false);
        }
    }, []);

    useFocusEffect(useCallback(() => { void cargar(); }, [cargar]));

    function elegirLibro(libro: LibroDto) {
        setId(libro.id);
        setImagen(null);
        setEstado(`Libro elegido: ${libro.titulo}. Ahora abre la galería o la cámara.`);
    }

    async function elegirImagen(origen: Origen) {
        if (subiendo) return;
        if (!id) {
            Alert.alert('Falta el libro', 'Selecciona un libro antes de elegir una imagen.');
            setEstado('Selecciona un libro antes de elegir la imagen.');
            return;
        }
        try {
            if (origen === 'camara') {
                const permiso = await ImagePicker.requestCameraPermissionsAsync();
                if (!permiso.granted) {
                    setEstado('Permiso de cámara denegado. Puedes usar la galería o habilitarlo en Ajustes.');
                    return;
                }
            }
            const resultado = origen === 'camara'
                ? await ImagePicker.launchCameraAsync({ mediaTypes: ['images'], quality: 0.7 })
                : await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], quality: 0.7 });
            if (resultado.canceled) return;
            const asset = resultado.assets[0];
            if (!asset) {
                setEstado('No se recibió ninguna imagen.');
                return;
            }
            setImagen(asset);
            setEstado('Vista previa LOCAL. Todavía NO se envió al servidor.');
        } catch (e) {
            setEstado(e instanceof Error ? e.message : 'No se pudo abrir la cámara o la galería.');
        }
    }

    async function subir() {
        if (subiendo) return;
        if (!id) {
            Alert.alert('Falta el libro', 'Selecciona un libro antes de subir.');
            setEstado('Selecciona un libro antes de subir.');
            return;
        }
        if (!imagen) {
            setEstado('Primero elige o toma una imagen.');
            return;
        }
        const numero = Number(id);
        if (!Number.isSafeInteger(numero) || numero <= 0) {
            setEstado('El ID del libro no es válido.');
            return;
        }
        setSubiendo(true);
        setEstado(`Subiendo imagen al backend… (${tamanoLegible(imagen.fileSize)})`);
        try {
            const respuesta = await enviarFotoLibro(numero, imagen.uri, mimeDe(imagen));
            setEstado(`El servidor guardó la imagen como ${respuesta.filename} (${respuesta.size} bytes).`);
        } catch (e) {
            setEstado(e instanceof Error ? e.message : 'No se pudo subir la imagen.');
        } finally {
            setSubiendo(false);
        }
    }

    const puedeSubir = !!imagen && !subiendo;

    return <ScrollView contentContainerStyle={styles.contenido}>
        <ReturnButton destinoSiNoHayHistorial="/remoto" />
        <Text style={styles.titulo}>Cámara, galería y foto de un libro</Text>
        <Text style={styles.ayuda}>
            La foto se asocia al libro por su ID. El permiso de cámara se pide solo al usarla;
            la galería usa el selector del sistema. El emulador puede no tener cámara.
        </Text>

        <Text style={styles.seccion}>1. Elige el libro remoto</Text>
        {cargando && <ActivityIndicator color={PALETTE.principal} style={styles.indicador} />}
        {!!error && <Text accessibilityRole="alert" style={styles.error}>{error}</Text>}
        {!cargando && !error && libros.length === 0 && <Text style={styles.vacio}>
            No hay libros remotos. Crea uno en el CRUD de Libros antes de subir una foto.
        </Text>}
        {libros.map(libro => {
            const elegido = id === libro.id;
            return <Pressable
                key={libro.id}
                accessibilityRole="button"
                accessibilityState={{ selected: elegido }}
                onPress={() => elegirLibro(libro)}
                style={[styles.opcion, elegido && styles.opcionElegida]}
            >
                <Text style={[styles.opcionTexto, elegido && styles.opcionTextoElegido]}>
                    {elegido ? '●' : '○'} {libro.titulo}
                </Text>
                <Text style={styles.opcionSub}>ID {libro.id} · {libro.editorial}</Text>
            </Pressable>;
        })}

        <Text style={styles.seccion}>2. Elige la imagen</Text>
        <Boton
            titulo="Seleccionar imagen de galería"
            disabled={subiendo}
            onPress={() => void elegirImagen('galeria')}
            estilo={styles.boton}
        />
        <Boton
            titulo="Tomar fotografía"
            variante="oscuro"
            disabled={subiendo}
            onPress={() => void elegirImagen('camara')}
            estilo={styles.boton}
        />

        {imagen && <View style={styles.vistaPrevia}>
            <Image source={{ uri: imagen.uri }} style={styles.foto} resizeMode="contain" />
            <Text style={styles.pieFoto}>
                {imagen.width} × {imagen.height} px · {mimeDe(imagen)} · {tamanoLegible(imagen.fileSize)}
            </Text>
        </View>}

        {imagen && imagen.fileSize !== undefined && imagen.fileSize > MAX_BYTES && <Text accessibilityRole="alert" style={styles.error}>
            Esta imagen pesa {tamanoLegible(imagen.fileSize)} y supera el límite de 4 MB.
            El servidor rechazará la subida.
        </Text>}

        <Text style={styles.seccion}>3. Confirma la subida</Text>
        <Boton
            titulo="Subir imagen al backend"
            cargando={subiendo}
            textoCargando="Subiendo…"
            disabled={!puedeSubir}
            onPress={() => void subir()}
        />
        {subiendo && <ActivityIndicator color={PALETTE.principal} style={styles.indicador} />}
        <Text accessibilityRole="alert" style={styles.estado}>{estado}</Text>
    </ScrollView>;
}

const styles = StyleSheet.create({
    contenido: { padding: 18, paddingBottom: 45 },
    titulo: { fontSize: 22, fontWeight: '800', color: PALETTE.principal, marginTop: 8 },
    ayuda: { color: PALETTE.secundario, lineHeight: 22, marginTop: 10 },
    seccion: {
        fontSize: 16,
        fontWeight: '800',
        color: PALETTE.principal,
        marginTop: 20,
        marginBottom: 8,
    },
    indicador: { marginTop: 12 },
    error: { color: PALETTE.error, marginVertical: 10, lineHeight: 21 },
    vacio: { color: PALETTE.secundario, lineHeight: 21, marginVertical: 8 },
    opcion: {
        backgroundColor: PALETTE.superficie,
        borderWidth: 1,
        borderColor: PALETTE.borde,
        borderRadius: 12,
        padding: 13,
        marginBottom: 8,
    },
    opcionElegida: { borderColor: PALETTE.acento, backgroundColor: PALETTE.acentoClaro },
    opcionTexto: { color: PALETTE.principal, fontWeight: '700' },
    opcionTextoElegido: { color: PALETTE.acento },
    opcionSub: { color: PALETTE.secundario, fontSize: 12, marginTop: 4 },
    // El aspecto lo aporta <Boton>; aquí solo la separación superior.
    boton: { marginTop: 10 },
    vistaPrevia: { marginTop: 14, alignItems: 'center' },
    foto: {
        width: '100%',
        height: 220,
        borderRadius: 12,
        backgroundColor: PALETTE.principal,
    },
    pieFoto: { color: PALETTE.secundario, fontSize: 12, marginTop: 6 },
    estado: { color: PALETTE.secundario, lineHeight: 21, marginTop: 14 },
});
