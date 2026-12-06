import { useEffect, useState } from 'react';
import { useRouter } from 'expo-router';
import { ActivityIndicator, Alert, StyleSheet, Text, View } from 'react-native';
import { UsuarioForm, type RolOpcion } from '../../../components/UsuarioForm';
import { rolesApi } from '../../../infra/http/rolesApi';
import { usuariosApi } from '../../../infra/http/usuariosApi';
import type { UsuarioFormValue } from '../../../domain/validaciones';
import { PALETTE } from '../../../theme/palette';

/**
 * Ruta /remoto/usuarios/nuevo : POST real a /api/usuarios.
 *
 * El rol se elige de GET /api/roles (el móvil no inventa ids). La contraseña es
 * obligatoria en el alta: sin ella el usuario no podría iniciar sesión.
 */
export default function NuevoUsuarioRemoto() {
    const router = useRouter();
    const [roles, setRoles] = useState<RolOpcion[]>([]);
    const [cargando, setCargando] = useState(true);
    const [guardando, setGuardando] = useState(false);
    const [error, setError] = useState('');

    useEffect(() => {
        let activo = true;
        rolesApi.listar()
            .then(valor => { if (activo) setRoles(valor); })
            .catch(e => { if (activo) setError(e instanceof Error ? e.message : 'Error inesperado'); })
            .finally(() => { if (activo) setCargando(false); });
        return () => { activo = false; };
    }, []);

    async function guardar(valor: UsuarioFormValue) {
        if (guardando || valor.idRol === null) return;
        setGuardando(true);
        try {
            const usuario = await usuariosApi.crear({
                idRol: valor.idRol,
                nombreCompleto: valor.nombreCompleto,
                estado: valor.estado,
                username: valor.username,
                password: valor.password,
            });
            const rol = roles.find(r => r.id === valor.idRol);
            if (rol?.nombreRol === 'LECTOR') {
                // La cuenta sola no puede reservar: la app usa la ficha de lector.
                Alert.alert(
                    'Cuenta creada: falta la ficha',
                    'Un usuario con rol LECTOR necesita además su ficha de lector, porque '
                    + 'las reservas y los préstamos se registran sobre la ficha y no sobre '
                    + 'la cuenta. Completa el número de lector y el contacto.',
                    [{
                        text: 'Completar ficha',
                        onPress: () => router.replace({
                            pathname: '/remoto/lectores/nuevo',
                            params: { idUsuario: String(usuario.id) },
                        }),
                    }],
                );
                return;
            }
            // Alta -> lista, sin duplicarla en el historial (regla del proyecto).
            if (router.canGoBack()) router.back();
            else router.replace('/remoto/usuarios');
        } catch (e) {
            Alert.alert('No se guardó', e instanceof Error ? e.message : 'Error inesperado');
        } finally {
            setGuardando(false);
        }
    }

    if (cargando) {
        return <View style={styles.centro}>
            <ActivityIndicator size="large" color={PALETTE.acento} />
        </View>;
    }

    return <View style={styles.contenido}>
        {!!error && <Text accessibilityRole="alert" style={styles.error}>{error}</Text>}
        {!error && <UsuarioForm
            roles={roles}
            exigirPassword
            textoBoton="Guardar en PostgreSQL"
            alGuardar={v => void guardar(v)}
        />}
        {!error && <Text style={styles.nota}>
            Si eliges el rol LECTOR, al guardar la cuenta pasas directamente a completar
            su ficha de lector. Sin ficha, la persona puede iniciar sesión y ver el
            catálogo, pero no reservar ni pedir préstamos.
        </Text>}
        {guardando && <ActivityIndicator color={PALETTE.acento} />}
        {guardando && <Text style={styles.aviso}>Enviando al servidor...</Text>}
    </View>;
}

const styles = StyleSheet.create({
    contenido: { flex: 1 },
    centro: { flex: 1, justifyContent: 'center', alignItems: 'center' },
    error: { padding: 18, color: PALETTE.error },
    aviso: { textAlign: 'center', color: PALETTE.secundario },
    nota: { paddingHorizontal: 18, paddingBottom: 30, color: PALETTE.secundario, lineHeight: 21 },
});
