import { useState } from 'react';
import { useRouter } from 'expo-router';
import { ActivityIndicator, Alert, StyleSheet, Text, View } from 'react-native';
import { AutorForm } from '../../../components/AutorForm';
import { autoresApi } from '../../../infra/http/autoresApi';
import type { AutorFormValue } from '../../../domain/validaciones';
import { PALETTE } from '../../../theme/palette';

/**
 * Ruta /remoto/autores/nuevo : POST real a /api/autores.
 * Solo navega cuando el servidor confirma el 201; si falla, muestra su mensaje.
 */
export default function NuevoAutorRemoto() {
    const router = useRouter();
    const [guardando, setGuardando] = useState(false);

    async function guardar(valor: AutorFormValue) {
        if (guardando) return;
        setGuardando(true);
        try {
            await autoresApi.crear(valor);
            // Alta -> lista, sin duplicarla en el historial (regla del proyecto).
            if (router.canGoBack()) router.back();
            else router.replace('/remoto/autores');
        } catch (e) {
            Alert.alert('No se guardó', e instanceof Error ? e.message : 'Error inesperado');
        } finally {
            setGuardando(false);
        }
    }

    return <View style={styles.contenido}>
        <AutorForm textoBoton="Guardar en PostgreSQL" alGuardar={v => void guardar(v)} />
        {guardando && <ActivityIndicator color={PALETTE.acento} />}
        {guardando && <Text style={styles.aviso}>Enviando al servidor...</Text>}
    </View>;
}

const styles = StyleSheet.create({
    contenido: { flex: 1 },
    aviso: { textAlign: 'center', color: PALETTE.secundario },
});
