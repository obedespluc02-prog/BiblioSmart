import { useEffect, useState } from 'react';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { ActivityIndicator, Alert, StyleSheet, Text, View } from 'react-native';
import { LectorForm } from '../../../../components/LectorForm';
import { lectoresApi, type LectorDto } from '../../../../infra/http/lectoresApi';
import { leerIdPositivo } from '../../../../utils/routeParams';
import type { LectorFormValue } from '../../../../domain/validaciones';
import { PALETTE } from '../../../../theme/palette';

/**
 * Ruta /remoto/lectores/editar/1, ... : PUT real a /api/lectores/{id}.
 *
 * Solo cambian el número y los datos de contacto; el usuario vinculado no se
 * puede mover (ActualizarLectorRequest no lo incluye).
 */
export default function EditarLectorRemoto() {
    const { id } = useLocalSearchParams<{ id: string }>();
    const router = useRouter();
    const numero = leerIdPositivo(id);
    const errorId = numero ? '' : 'ID incorrecto: la ruta debe ser un número positivo.';

    const [lector, setLector] = useState<LectorDto | null>(null);
    const [error, setError] = useState('');
    const [guardando, setGuardando] = useState(false);

    useEffect(() => {
        if (!numero) return;
        let activo = true;
        lectoresApi.obtener(numero)
            .then(valor => { if (activo) setLector(valor); })
            .catch(e => { if (activo) setError(e instanceof Error ? e.message : 'Error inesperado'); });
        return () => { activo = false; };
    }, [numero]);

    async function guardar(valor: LectorFormValue) {
        if (!numero || !lector || guardando) return;
        setGuardando(true);
        try {
            await lectoresApi.editar(numero, {
                nroLector: valor.nroLector,
                datosContacto: valor.datosContacto,
            });
            // Edición -> se vuelve a la lista, que se refresca al enfocar.
            if (router.canGoBack()) router.back();
            else router.replace('/remoto/lectores');
        } catch (e) {
            Alert.alert('No se guardó', e instanceof Error ? e.message : 'Error inesperado');
        } finally {
            setGuardando(false);
        }
    }

    const mensajeError = error || errorId;

    return <View style={styles.contenido}>
        {!!mensajeError && <Text accessibilityRole="alert" style={styles.error}>{mensajeError}</Text>}
        {!lector && !mensajeError && <ActivityIndicator size="large" color={PALETTE.acento} />}
        {lector && <LectorForm
            key={lector.id}
            usuariosDisponibles={[]}
            usuarioActual={{
                username: lector.username ?? 'sin usuario',
                nombreCompleto: lector.nombreCompleto ?? 'Sin usuario vinculado',
            }}
            valorInicial={{
                idUsuario: lector.idUsuario,
                nroLector: lector.nroLector,
                datosContacto: lector.datosContacto,
            }}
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
