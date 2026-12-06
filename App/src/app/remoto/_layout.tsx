import { Redirect, Stack } from 'expo-router';
import { ActivityIndicator, StyleSheet, View } from 'react-native';
import { useAuth } from '../../state/AuthContext';
import { PALETTE } from '../../theme/palette';

/**
 * Protector del área remota.
 * Ocultar botones no protege datos: el backend también exige el token y el rol.
 * Si no hay sesión, cualquier ruta /remoto/... redirige a /login.
 *
 * El menú y las rutas se organizan por lo que cada rol NECESITA, no por lo que
 * la API permite:
 *   - LECTOR: el catálogo de libros (consulta) y sus propios movimientos.
 *   - BIBLIOTECARIO: circulación, catálogo completo y personas (lectores/usuarios).
 *   - ADMINISTRADOR: además, los roles del sistema.
 *
 * Stack.Protected evita que un lector llegue a un formulario de gestión escribiendo
 * la URL a mano. La autorización real sigue siendo el 403 de Spring.
 */
export default function RemotoLayout() {
    const { cargando, token, esPersonal, esAdministrador } = useAuth();

    if (cargando) {
        return (
            <View style={styles.cargando}>
                <ActivityIndicator color={PALETTE.principal} />
            </View>
        );
    }

    if (!token) return <Redirect href="/login" />;

    return (
        <Stack
            screenOptions={{
                headerStyle: { backgroundColor: PALETTE.principal },
                headerTintColor: PALETTE.superficie,
                headerTitleStyle: { fontWeight: 'bold' },
                contentStyle: { backgroundColor: PALETTE.fondo },
            }}
        >
            <Stack.Screen name="index" options={{ title: 'Biblioteca' }} />
            <Stack.Screen name="sesion" options={{ title: 'Mi sesión' }} />
            <Stack.Screen name="mi-cuenta" options={{ title: 'Mi cuenta' }} />

            {/* Catálogo de consulta: lo usan tanto el lector como el personal. */}
            <Stack.Screen name="libros/index" options={{ title: 'Libros' }} />
            <Stack.Screen name="libros/[id]" options={{ title: 'Ficha del libro' }} />

            {/* Gestión de la biblioteca: solo personal. */}
            <Stack.Protected guard={esPersonal} redirectTo="/remoto">
                <Stack.Screen name="usuarios/index" options={{ title: 'Usuarios' }} />
                <Stack.Screen name="usuarios/nuevo" options={{ title: 'Nuevo usuario' }} />
                <Stack.Screen name="usuarios/editar/[id]" options={{ title: 'Editar usuario' }} />
                <Stack.Screen name="lectores/index" options={{ title: 'Lectores' }} />
                <Stack.Screen name="lectores/[id]" options={{ title: 'Ficha del lector' }} />
                <Stack.Screen name="lectores/nuevo" options={{ title: 'Nueva ficha de lector' }} />
                <Stack.Screen name="lectores/editar/[id]" options={{ title: 'Editar ficha de lector' }} />
                <Stack.Screen name="autores/index" options={{ title: 'Autores' }} />
                <Stack.Screen name="autores/nuevo" options={{ title: 'Nuevo autor' }} />
                <Stack.Screen name="autores/editar/[id]" options={{ title: 'Editar autor' }} />
                <Stack.Screen name="ejemplares/index" options={{ title: 'Ejemplares' }} />
                <Stack.Screen name="ejemplares/nuevo" options={{ title: 'Nuevo ejemplar' }} />
                <Stack.Screen name="ejemplares/[id]" options={{ title: 'Detalle del ejemplar' }} />
                <Stack.Screen name="editoriales/index" options={{ title: 'Editoriales' }} />
                <Stack.Screen name="editoriales/[id]" options={{ title: 'Detalle de la editorial' }} />
                <Stack.Screen name="editoriales/nuevo" options={{ title: 'Nueva editorial' }} />
                <Stack.Screen name="editoriales/editar/[id]" options={{ title: 'Editar editorial' }} />
                <Stack.Screen name="libros/nuevo" options={{ title: 'Nuevo libro' }} />
                <Stack.Screen name="libros/editar/[id]" options={{ title: 'Editar libro' }} />
                <Stack.Screen name="prestamos/index" options={{ title: 'Préstamos' }} />
                <Stack.Screen name="prestamos/nuevo" options={{ title: 'Nuevo préstamo' }} />
                <Stack.Screen name="reservas/index" options={{ title: 'Reservas' }} />
                <Stack.Screen name="reservas/nuevo" options={{ title: 'Nueva reserva' }} />
                <Stack.Screen name="sanciones/index" options={{ title: 'Sanciones' }} />
                <Stack.Screen name="sanciones/nuevo" options={{ title: 'Registrar sanción' }} />
                <Stack.Screen name="fotos" options={{ title: 'Cámara y fotos' }} />
            </Stack.Protected>

            {/* Configuración del sistema: solo administrador. */}
            <Stack.Protected guard={esAdministrador} redirectTo="/remoto">
                <Stack.Screen name="roles/index" options={{ title: 'Roles' }} />
                <Stack.Screen name="roles/nuevo" options={{ title: 'Nuevo rol' }} />
                <Stack.Screen name="roles/editar/[id]" options={{ title: 'Editar rol' }} />
                <Stack.Screen name="auditoria/index" options={{ title: 'Auditoría' }} />
            </Stack.Protected>
        </Stack>
    );
}

const styles = StyleSheet.create({
    cargando: { flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: PALETTE.fondo },
});
