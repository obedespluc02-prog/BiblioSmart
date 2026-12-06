import { useEffect, useState } from 'react';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { ActivityIndicator, Alert, StyleSheet, Text, View } from 'react-native';
import { EditorialForm } from '../../../../components/EditorialForm';
import { editorialesApi, type EditorialDto } from '../../../../infra/http/editorialesApi';
import { esConflictoDeVersion, mensajeDeError } from '../../../../utils/errores';
import { leerIdPositivo } from '../../../../utils/routeParams';
import type { EditorialFormValue } from '../../../../domain/validaciones';
import { PALETTE } from '../../../../theme/palette';

/**
 * Ruta /remoto/editoriales/editar/1, ... : PUT real a /api/editoriales/{id}.
 * Primero consulta el registro; si no existe, no muestra el formulario.
 */
export default function EditarEditorialRemota() {
    const { id } = useLocalSearchParams<{ id: string }>();
    const router = useRouter();
    const numero = leerIdPositivo(id);
    const errorId = numero ? '' : 'ID incorrecto: la ruta debe ser un número positivo.';
    const [editorial, setEditorial] = useState<EditorialDto | null>(null);
    const [error, setError] = useState('');
    const [guardando, setGuardando] = useState(false);

    useEffect(() => {
        if (!numero) return;
        let activo = true;
        editorialesApi.obtener(numero)
            .then(valor => { if (activo) setEditorial(valor); })
            .catch(e => { if (activo) setError(e instanceof Error ? e.message : 'Error inesperado'); });
        return () => { activo = false; };
    }, [numero]);

    function volver() {
        // Edición -> ficha del registro editado (que se refresca al enfocar).
        if (router.canGoBack()) router.back();
        else router.replace({ pathname: '/remoto/editoriales/[id]', params: { id: String(numero) } });
    }

    async function guardar(valor: EditorialFormValue) {
        if (!numero || !editorial || guardando) return;
        setGuardando(true);
        try {
            // Se envía la versión leída al abrir el formulario: si otra persona
            // guardó antes, el backend responde 409 y no se pisa su cambio.
            await editorialesApi.editar(numero, valor, editorial.version);
            volver();
        } catch (e) {
            if (esConflictoDeVersion(e)) {
                Alert.alert('Editorial desactualizada', mensajeDeError(e), [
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

    return <View style={styles.contenido}>
        {!!mensajeError && <Text accessibilityRole="alert" style={styles.error}>{mensajeError}</Text>}
        {!editorial && !mensajeError && <ActivityIndicator size="large" color={PALETTE.acento} />}
        {editorial && <EditorialForm
            key={editorial.id}
            valorInicial={{ nombre: editorial.nombre }}
            textoBoton="Actualizar en PostgreSQL"
            alGuardar={v => void guardar(v)}
        />}
        {guardando && <ActivityIndicator color={PALETTE.acento} />}
    </View>;
}

const styles = StyleSheet.create({
    contenido: { flex: 1 },
    error: { padding: 15, color: PALETTE.error },
});
