import { useEffect, useState } from 'react';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { ActivityIndicator, Alert, StyleSheet, Text, View } from 'react-native';
import { LibroForm } from '../../../../components/LibroForm';
import { editorialesApi, type EditorialDto } from '../../../../infra/http/editorialesApi';
import { autoresApi, type AutorDto } from '../../../../infra/http/autoresApi';
import { aFormulario, aPayload, librosApi, type LibroDto } from '../../../../infra/http/librosApi';
import { librosAutoresApi, type LibroAutorDto } from '../../../../infra/http/librosAutoresApi';
import { esConflictoDeVersion, mensajeDeError } from '../../../../utils/errores';
import type { LibroFormValue } from '../../../../domain/validaciones';
import { calcularCambiosAutores } from '../../../../utils/autores';
import { leerIdPositivo } from '../../../../utils/routeParams';
import { PALETTE } from '../../../../theme/palette';

/**
 * Ruta /remoto/libros/editar/1, ... : PUT real a /api/libros/{id}.
 * Consulta el libro, las editoriales, los autores y las relaciones actuales.
 * Al guardar, actualiza el libro y aplica solo los cambios de autores:
 *   - autores nuevos  -> POST /api/libros-autores
 *   - autores quitados -> DELETE /api/libros-autores/{id}
 */
export default function EditarLibroRemoto() {
    const { id } = useLocalSearchParams<{ id: string }>();
    const router = useRouter();
    const numero = leerIdPositivo(id);
    const errorId = numero ? '' : 'ID incorrecto: la ruta debe ser un número positivo.';
    const [libro, setLibro] = useState<LibroDto | null>(null);
    const [editoriales, setEditoriales] = useState<EditorialDto[]>([]);
    const [autores, setAutores] = useState<AutorDto[]>([]);
    const [relaciones, setRelaciones] = useState<LibroAutorDto[]>([]);
    const [error, setError] = useState('');
    const [guardando, setGuardando] = useState(false);

    useEffect(() => {
        if (!numero) return;
        let vivo = true;
        Promise.all([
            librosApi.obtener(numero),
            editorialesApi.listar(),
            autoresApi.listar(),
            librosAutoresApi.listar(),
        ])
            .then(([l, e, a, rel]) => {
                if (!vivo) return;
                setLibro(l);
                setEditoriales(e);
                setAutores(a);
                setRelaciones(rel.filter(r => r.idLibro === numero));
            })
            .catch(e => { if (vivo) setError(e instanceof Error ? e.message : 'Error inesperado'); });
        return () => { vivo = false; };
    }, [numero]);

    function volver() {
        // Edición -> ficha del libro editado (que se refresca al enfocar).
        if (router.canGoBack()) router.back();
        else router.replace({ pathname: '/remoto/libros/[id]', params: { id: libro?.id ?? String(numero) } });
    }

    async function guardar(valor: LibroFormValue, idsAutores: number[]) {
        if (!libro || guardando) return;
        const payload = aPayload(valor, editoriales);
        if (!payload) {
            Alert.alert('Falta la editorial', 'Elige una editorial que exista en el servidor.');
            return;
        }
        setGuardando(true);
        try {
            // Se envía la versión leída al abrir el formulario: si otra persona
            // guardó antes, el backend responde 409 y no se pisa su cambio.
            await librosApi.editar(Number(libro.id), payload, libro.version);

            const iniciales = relaciones.map(r => r.idAutor);
            const { agregar, quitar } = calcularCambiosAutores(iniciales, idsAutores);
            const operaciones: Promise<unknown>[] = [
                ...quitar.map(idAutor => {
                    const relacion = relaciones.find(r => r.idAutor === idAutor);
                    return relacion ? librosAutoresApi.eliminar(relacion.id) : Promise.resolve();
                }),
                ...agregar.map(idAutor => librosAutoresApi.crear(Number(libro.id), idAutor)),
            ];
            const resultados = await Promise.allSettled(operaciones);
            const fallos = resultados
                .filter((r): r is PromiseRejectedResult => r.status === 'rejected')
                .map(r => r.reason instanceof Error ? r.reason.message : 'Error inesperado');

            if (fallos.length > 0) {
                Alert.alert(
                    'Libro guardado con avisos',
                    `Los datos del libro se guardaron, pero ${fallos.length} cambio(s) de autores falló:\n\n${fallos.join('\n')}`,
                    [{ text: 'Entendido', onPress: volver }],
                );
            } else {
                volver();
            }
        } catch (e) {
            if (esConflictoDeVersion(e)) {
                Alert.alert('Libro desactualizado', mensajeDeError(e), [
                    { text: 'Seguir editando' },
                    { text: 'Volver y recargar', onPress: volver },
                ]);
            } else {
                Alert.alert('No se guardó', mensajeDeError(e));
            }
        } finally {
            setGuardando(false);
        }
    }

    const mensajeError = error || errorId;

    if (mensajeError) return <View style={styles.contenido}>
        <Text accessibilityRole="alert" style={styles.error}>{mensajeError}</Text>
    </View>;

    if (!libro) return <View style={styles.centro}>
        <ActivityIndicator size="large" color={PALETTE.acento} />
    </View>;

    const inicial = aFormulario(libro, editoriales);

    return <View style={styles.contenido}>
        {inicial.id_editorial === null && <Text style={styles.aviso}>
            La editorial «{libro.editorial}» ya no existe en el servidor: elige otra antes de guardar.
        </Text>}
        <LibroForm
            key={libro.id}
            editoriales={editoriales}
            autores={autores}
            autoresIniciales={relaciones.map(r => r.idAutor)}
            valorInicial={inicial}
            textoBoton="Actualizar en PostgreSQL"
            alGuardar={(v, ids) => void guardar(v, ids)}
        />
        {guardando && <ActivityIndicator color={PALETTE.acento} />}
    </View>;
}

const styles = StyleSheet.create({
    contenido: { flex: 1 },
    centro: { flex: 1, justifyContent: 'center' },
    error: { padding: 20, color: PALETTE.error, lineHeight: 22 },
    aviso: { padding: 15, color: PALETTE.acento, lineHeight: 21, fontSize: 13 },
});
