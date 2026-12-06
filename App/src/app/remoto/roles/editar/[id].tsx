import { useEffect, useState } from 'react';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { ActivityIndicator, Alert, StyleSheet, Text, View } from 'react-native';
import { RolForm } from '../../../../components/RolForm';
import { rolesApi, type RolDto } from '../../../../infra/http/rolesApi';
import type { RolFormValue } from '../../../../domain/validaciones';
import { leerIdPositivo } from '../../../../utils/routeParams';
import { PALETTE } from '../../../../theme/palette';

/**
 * Ruta /remoto/roles/editar/1, ... : PUT /api/roles/{id} (solo ADMINISTRADOR).
 */
export default function EditarRolRemoto() {
    const { id } = useLocalSearchParams<{ id: string }>();
    const router = useRouter();
    const numero = leerIdPositivo(id);
    const errorId = numero ? '' : 'ID incorrecto: la ruta debe ser un número positivo.';

    const [rol, setRol] = useState<RolDto | null>(null);
    const [error, setError] = useState('');
    const [guardando, setGuardando] = useState(false);

    useEffect(() => {
        if (!numero) return;
        let activo = true;
        rolesApi.obtener(numero)
            .then(valor => { if (activo) setRol(valor); })
            .catch(e => { if (activo) setError(e instanceof Error ? e.message : 'Error inesperado'); });
        return () => { activo = false; };
    }, [numero]);

    async function guardar(valor: RolFormValue) {
        if (!numero || !rol || guardando) return;
        setGuardando(true);
        try {
            await rolesApi.editar(numero, {
                nombreRol: valor.nombreRol,
                descripcion: valor.descripcion,
            });
            // Edición -> lista (no hay ficha propia del rol).
            if (router.canGoBack()) router.back();
            else router.replace('/remoto/roles');
        } catch (e) {
            Alert.alert('No se guardó el rol', e instanceof Error ? e.message : 'Error inesperado');
        } finally {
            setGuardando(false);
        }
    }

    const mensajeError = error || errorId;

    return <View style={styles.contenido}>
        {!!mensajeError && <Text accessibilityRole="alert" style={styles.error}>{mensajeError}</Text>}
        {!rol && !mensajeError && <ActivityIndicator size="large" color={PALETTE.acento} />}
        {rol && <RolForm
            key={rol.id}
            valorInicial={{
                nombreRol: rol.nombreRol,
                descripcion: rol.descripcion ?? '',
            }}
            textoBoton="Actualizar en PostgreSQL"
            alGuardar={v => void guardar(v)}
        />}
        {guardando && <ActivityIndicator color={PALETTE.acento} />}
    </View>;
}

const styles = StyleSheet.create({
    contenido: { flex: 1 },
    error: { padding: 18, color: PALETTE.error },
});
