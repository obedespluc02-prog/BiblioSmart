import { useState } from 'react';
import { useRouter } from 'expo-router';
import { ActivityIndicator, Alert, StyleSheet, Text, View } from 'react-native';
import { EditorialForm } from '../../../components/EditorialForm';
import { editorialesApi } from '../../../infra/http/editorialesApi';
import type { EditorialFormValue } from '../../../domain/validaciones';
import { PALETTE } from '../../../theme/palette';

/**
 * Ruta /remoto/editoriales/nuevo : POST real a /api/editoriales.
 * Solo navega cuando el servidor confirma el 201; si falla, muestra el mensaje del backend.
 */
export default function NuevaEditorialRemota() {
    const router = useRouter();
    const [guardando, setGuardando] = useState(false);

    async function guardar(valor: EditorialFormValue) {
        if (guardando) return;
        setGuardando(true);
        try {
            await editorialesApi.crear(valor);
            // Alta -> lista, sin duplicarla en el historial (regla del proyecto).
            if (router.canGoBack()) router.back();
            else router.replace('/remoto/editoriales');
        } catch (e) {
            Alert.alert('No se guardó', e instanceof Error ? e.message : 'Error inesperado');
        } finally {
            setGuardando(false);
        }
    }

    return <View style={styles.contenido}>
        <EditorialForm textoBoton="Guardar en PostgreSQL" alGuardar={v => void guardar(v)} />
        {guardando && <ActivityIndicator color={PALETTE.acento} />}
        {guardando && <Text style={styles.aviso}>Enviando al servidor...</Text>}
    </View>;
}

const styles = StyleSheet.create({
    contenido: { flex: 1 },
    aviso: { textAlign: 'center', color: PALETTE.secundario },
});
