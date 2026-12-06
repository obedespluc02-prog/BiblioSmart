import { useEffect, useState } from 'react';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { ActivityIndicator, Alert, StyleSheet, Text, View } from 'react-native';
import { AutorForm } from '../../../../components/AutorForm';
import { autoresApi, type AutorDto } from '../../../../infra/http/autoresApi';
import { leerIdPositivo } from '../../../../utils/routeParams';
import type { AutorFormValue } from '../../../../domain/validaciones';
import { PALETTE } from '../../../../theme/palette';

/**
 * Ruta /remoto/autores/editar/1, ... : PUT real a /api/autores/{id}.
 * Primero consulta el registro; si no existe, no muestra el formulario.
 */
export default function EditarAutorRemoto() {
    const { id } = useLocalSearchParams<{ id: string }>();
    const router = useRouter();
    const numero = leerIdPositivo(id);
    const errorId = numero ? '' : 'ID incorrecto: la ruta debe ser un número positivo.';
    const [autor, setAutor] = useState<AutorDto | null>(null);
    const [error, setError] = useState('');
    const [guardando, setGuardando] = useState(false);

    useEffect(() => {
        if (!numero) return;
        let activo = true;
        autoresApi.obtener(numero)
            .then(valor => { if (activo) setAutor(valor); })
            .catch(e => { if (activo) setError(e instanceof Error ? e.message : 'Error inesperado'); });
        return () => { activo = false; };
    }, [numero]);

    async function guardar(valor: AutorFormValue) {
        if (!numero || !autor || guardando) return;
        setGuardando(true);
        try {
            await autoresApi.editar(numero, valor);
            // Edición -> se vuelve a la lista, que se refresca al enfocar.
            if (router.canGoBack()) router.back();
            else router.replace('/remoto/autores');
        } catch (e) {
            Alert.alert('No se guardó', e instanceof Error ? e.message : 'Error inesperado');
        } finally {
            setGuardando(false);
        }
    }

    const mensajeError = error || errorId;

    return <View style={styles.contenido}>
        {!!mensajeError && <Text accessibilityRole="alert" style={styles.error}>{mensajeError}</Text>}
        {!autor && !mensajeError && <ActivityIndicator size="large" color={PALETTE.acento} />}
        {autor && <AutorForm
            key={autor.id}
            valorInicial={{ nombre: autor.nombre }}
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
