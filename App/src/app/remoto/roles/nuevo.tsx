import { useState } from 'react';
import { useRouter } from 'expo-router';
import { ActivityIndicator, Alert, StyleSheet, Text, View } from 'react-native';
import { RolForm } from '../../../components/RolForm';
import { rolesApi } from '../../../infra/http/rolesApi';
import type { RolFormValue } from '../../../domain/validaciones';
import { PALETTE } from '../../../theme/palette';

/**
 * Ruta /remoto/roles/nuevo : POST /api/roles (solo ADMINISTRADOR).
 *
 * Los roles base son configuración del sistema (migración V2). Crear uno nuevo
 * solo tiene sentido si la app va a usarlo; el backend lo permite y audita.
 */
export default function NuevoRolRemoto() {
    const router = useRouter();
    const [guardando, setGuardando] = useState(false);

    async function guardar(valor: RolFormValue) {
        if (guardando) return;
        setGuardando(true);
        try {
            await rolesApi.crear({
                nombreRol: valor.nombreRol,
                descripcion: valor.descripcion,
            });
            // Alta -> lista (regla del proyecto).
            if (router.canGoBack()) router.back();
            else router.replace('/remoto/roles');
        } catch (e) {
            Alert.alert('No se creó el rol', e instanceof Error ? e.message : 'Error inesperado');
        } finally {
            setGuardando(false);
        }
    }

    return <View style={styles.contenido}>
        <RolForm textoBoton="Crear rol en PostgreSQL" alGuardar={v => void guardar(v)} />
        {guardando && <ActivityIndicator color={PALETTE.acento} />}
        {guardando && <Text style={styles.aviso}>Enviando al servidor...</Text>}
    </View>;
}

const styles = StyleSheet.create({
    contenido: { flex: 1 },
    aviso: { textAlign: 'center', color: PALETTE.secundario },
});
