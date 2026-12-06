import { useEffect, useState } from 'react';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { ActivityIndicator, Alert, StyleSheet, Text, View } from 'react-native';
import { UsuarioForm, type RolOpcion } from '../../../../components/UsuarioForm';
import { rolesApi } from '../../../../infra/http/rolesApi';
import { usuariosApi, type UsuarioDto } from '../../../../infra/http/usuariosApi';
import { esConflictoDeVersion, mensajeDeError } from '../../../../utils/errores';
import { leerIdPositivo } from '../../../../utils/routeParams';
import type { UsuarioFormValue } from '../../../../domain/validaciones';
import { PALETTE } from '../../../../theme/palette';

/**
 * Ruta /remoto/usuarios/editar/1, ... : PUT real a /api/usuarios/{id}.
 *
 * La contraseña es opcional en la edición: si se deja vacía, el backend
 * conserva la actual. El usuario administrador del sistema (id 1) no se puede
 * eliminar, pero sí editar.
 */
export default function EditarUsuarioRemoto() {
    const { id } = useLocalSearchParams<{ id: string }>();
    const router = useRouter();
    const numero = leerIdPositivo(id);
    const errorId = numero ? '' : 'ID incorrecto: la ruta debe ser un número positivo.';

    const [usuario, setUsuario] = useState<UsuarioDto | null>(null);
    const [roles, setRoles] = useState<RolOpcion[]>([]);
    const [error, setError] = useState('');
    const [guardando, setGuardando] = useState(false);

    useEffect(() => {
        if (!numero) return;
        let activo = true;
        Promise.all([usuariosApi.obtener(numero), rolesApi.listar()])
            .then(([usuarioServidor, rolesServidor]) => {
                if (!activo) return;
                setUsuario(usuarioServidor);
                setRoles(rolesServidor);
            })
            .catch(e => {
                if (activo) setError(e instanceof Error ? e.message : 'Error inesperado');
            });
        return () => { activo = false; };
    }, [numero]);

    function volver() {
        // Edición -> se vuelve a la lista, que se refresca al enfocar.
        if (router.canGoBack()) router.back();
        else router.replace('/remoto/usuarios');
    }

    async function guardar(valor: UsuarioFormValue) {
        if (!numero || !usuario || valor.idRol === null || guardando) return;
        setGuardando(true);
        try {
            await usuariosApi.editar(numero, {
                idRol: valor.idRol,
                nombreCompleto: valor.nombreCompleto,
                estado: valor.estado,
                username: valor.username,
                // Vacío = no cambiar la contraseña actual (el backend lo interpreta así).
                ...(valor.password ? { password: valor.password } : {}),
                // Bloqueo optimista: si otra persona guardó antes, el backend responde 409.
                version: usuario.version,
            });
            // Edición -> se vuelve a la lista, que se refresca al enfocar.
            volver();
        } catch (e) {
            if (esConflictoDeVersion(e)) {
                Alert.alert('Usuario desactualizado', mensajeDeError(e), [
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
        {!usuario && !mensajeError && <ActivityIndicator size="large" color={PALETTE.acento} />}
        {usuario && <UsuarioForm
            key={usuario.id}
            roles={roles}
            exigirPassword={false}
            valorInicial={{
                idRol: usuario.idRol,
                nombreCompleto: usuario.nombreCompleto,
                username: usuario.username,
                password: '',
                confirmacion: '',
                estado: usuario.estado,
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
