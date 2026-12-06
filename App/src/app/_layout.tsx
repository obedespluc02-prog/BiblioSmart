import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { AuthProvider } from '../state/AuthContext';
import { PALETTE } from '../theme/palette';

/**
 * Punto de entrada de rutas y proveedores globales.
 *
 * BiblioSmart es 100 % remoto: no hay CRUD en memoria ni caché local.
 *   - `/`        bienvenida (pública)
 *   - `/login`   credenciales del backend
 *   - `/remoto`  área protegida: catálogo, circulación y administración
 *
 * AuthProvider envuelve toda la app; el guard de `/remoto` redirige a /login
 * cuando no hay token.
 */
export default function RootLayout() {
    return (
        <SafeAreaProvider>
            <AuthProvider>
                <StatusBar style="light" />
                <Stack
                    screenOptions={{
                        headerStyle: { backgroundColor: PALETTE.principal },
                        headerTintColor: PALETTE.superficie,
                        headerTitleStyle: { fontWeight: 'bold' },
                        contentStyle: { backgroundColor: PALETTE.fondo },
                    }}
                >
                    <Stack.Screen name="index" options={{ headerShown: false }} />
                    <Stack.Screen name="login" options={{ title: 'Iniciar sesión' }} />
                    <Stack.Screen name="servidor" options={{ title: 'Servidor' }} />
                    <Stack.Screen name="remoto" options={{ headerShown: false }} />
                    <Stack.Screen name="+not-found" options={{ title: 'Ruta desconocida' }} />
                </Stack>
            </AuthProvider>
        </SafeAreaProvider>
    );
}
