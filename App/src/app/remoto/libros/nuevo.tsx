import { useCallback, useState } from 'react';
import { Link, useFocusEffect, useRouter } from 'expo-router';
import { ActivityIndicator, Alert, Pressable, StyleSheet, Text, View } from 'react-native';
import { LibroForm } from '../../../components/LibroForm';
import { editorialesApi, type EditorialDto } from '../../../infra/http/editorialesApi';
import { autoresApi, type AutorDto } from '../../../infra/http/autoresApi';
import { librosApi, aPayload } from '../../../infra/http/librosApi';
import { librosAutoresApi } from '../../../infra/http/librosAutoresApi';
import type { LibroFormValue } from '../../../domain/validaciones';
import { PALETTE } from '../../../theme/palette';

/**
 * Ruta /remoto/libros/nuevo : POST real a /api/libros y a /api/libros-autores.
 * La editorial se elige de la lista remota y se envía por NOMBRE (el backend
 * crea la editorial si el nombre no existe; por eso nunca se escribe a mano).
 * Los autores marcados se asignan después de crear el libro, porque la relación
 * necesita el id que asigna PostgreSQL.
 */
export default function NuevoLibroRemoto() {
    const router = useRouter();
    const [editoriales, setEditoriales] = useState<EditorialDto[]>([]);
    const [autores, setAutores] = useState<AutorDto[]>([]);
    const [cargando, setCargando] = useState(true);
    const [error, setError] = useState('');
    const [guardando, setGuardando] = useState(false);

    const cargar = useCallback(async () => {
        setCargando(true);
        setError('');
        try {
            const [listaEditoriales, listaAutores] = await Promise.all([
                editorialesApi.listar(),
                autoresApi.listar(),
            ]);
            setEditoriales(listaEditoriales);
            setAutores(listaAutores);
        } catch (e) {
            setError(e instanceof Error ? e.message : 'Error inesperado');
        } finally {
            setCargando(false);
        }
    }, []);

    // Al volver de crear una editorial o un autor, las opciones se actualizan.
    useFocusEffect(useCallback(() => { void cargar(); }, [cargar]));

    function volver() {
        // Alta -> lista, sin duplicarla en el historial (regla del proyecto).
        if (router.canGoBack()) router.back();
        else router.replace('/remoto/libros');
    }

    async function guardar(valor: LibroFormValue, idsAutores: number[]) {
        if (guardando) return;
        const payload = aPayload(valor, editoriales);
        if (!payload) {
            Alert.alert('Falta la editorial', 'Elige una editorial que exista en el servidor.');
            return;
        }
        setGuardando(true);
        try {
            const creado = await librosApi.crear(payload);
            const resultados = await Promise.allSettled(
                idsAutores.map(idAutor => librosAutoresApi.crear(Number(creado.id), idAutor)),
            );
            const fallos = resultados
                .filter((r): r is PromiseRejectedResult => r.status === 'rejected')
                .map(r => r.reason instanceof Error ? r.reason.message : 'Error inesperado');

            if (fallos.length > 0) {
                Alert.alert(
                    'Libro creado con avisos',
                    `El libro se guardó, pero no se pudieron asignar ${fallos.length} autor(es):\n\n${fallos.join('\n')}`,
                    [{ text: 'Entendido', onPress: volver }],
                );
            } else {
                volver();
            }
        } catch (e) {
            Alert.alert('No se guardó', e instanceof Error ? e.message : 'Error inesperado');
        } finally {
            setGuardando(false);
        }
    }

    if (cargando) return <View style={styles.centro}>
        <ActivityIndicator size="large" color={PALETTE.acento} />
    </View>;

    if (error) return <View style={styles.contenido}>
        <Text accessibilityRole="alert" style={styles.error}>{error}</Text>
    </View>;

    if (!editoriales.length) return <View style={styles.contenido}>
        <Text style={styles.aviso}>Primero crea una editorial REMOTA: un libro no puede existir sin editorial.</Text>
        <Link href="/remoto/editoriales/nuevo" asChild>
            <Pressable style={styles.boton} accessibilityRole="link">
                <Text style={styles.blanco}>+ Crear editorial remota</Text>
            </Pressable>
        </Link>
    </View>;

    return <View style={styles.contenido}>
        <LibroForm
            editoriales={editoriales}
            autores={autores}
            textoBoton="Guardar en PostgreSQL"
            alGuardar={(v, ids) => void guardar(v, ids)}
        />
        {guardando && <ActivityIndicator color={PALETTE.acento} />}
        {guardando && <Text style={styles.enviando}>Enviando al servidor...</Text>}
    </View>;
}

const styles = StyleSheet.create({
    contenido: { flex: 1 },
    centro: { flex: 1, justifyContent: 'center' },
    error: { padding: 20, color: PALETTE.error, lineHeight: 22 },
    aviso: { padding: 20, color: PALETTE.secundario, lineHeight: 22 },
    boton: { backgroundColor: PALETTE.acento, padding: 16, borderRadius: 11, marginHorizontal: 20 },
    blanco: { color: PALETTE.superficie, fontWeight: '800', textAlign: 'center' },
    enviando: { textAlign: 'center', color: PALETTE.secundario, marginBottom: 10 },
});
