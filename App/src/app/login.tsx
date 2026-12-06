import { router } from 'expo-router';
import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, TextInput } from 'react-native';
import { Boton } from '../components/Boton';
import { useAuth } from '../state/AuthContext';
import { PALETTE } from '../theme/palette';

/**
 * Ruta /login : credenciales del backend.
 * Al entrar, el token se guarda en SecureStore y el guard de /remoto deja pasar.
 */
export default function LoginScreen() {
    const { iniciarSesion, buscandoServidor } = useAuth();
    const [usuario, setUsuario] = useState('');
    const [contrasena, setContrasena] = useState('');
    const [error, setError] = useState('');
    const [cargando, setCargando] = useState(false);

    async function entrar() {
        if (!usuario.trim() || !contrasena) {
            setError('Usuario y contraseña son obligatorios.');
            return;
        }
        setCargando(true);
        setError('');
        try {
            await iniciarSesion(usuario, contrasena);
            router.replace('/remoto');
        } catch (e) {
            setError(e instanceof Error ? e.message : 'Error inesperado al iniciar sesión.');
        } finally {
            setCargando(false);
        }
    }

    return (
        <ScrollView contentContainerStyle={styles.contenido} keyboardShouldPersistTaps="handled">
            <Pressable
                accessibilityRole="button"
                onPress={() => {
                    if (router.canGoBack()) router.back();
                    else router.replace('/');
                }}
                style={styles.volver}
            >
                <Text style={styles.volverTexto}>← Volver a la bienvenida</Text>
            </Pressable>
            <Text style={styles.titulo}>Iniciar sesión</Text>
            <Text style={styles.ayuda}>
                Cada persona entra con su propio usuario y contraseña. Las cuentas las
                crea el personal de biblioteca (BIBLIOTECARIO o ADMINISTRADOR) desde
                Usuarios; no hay registro público. ¿No tienes cuenta? Pídesela al personal.
            </Text>

            <Text style={styles.label}>USUARIO</Text>
            <TextInput
                accessibilityLabel="Usuario"
                autoCapitalize="none"
                autoCorrect={false}
                value={usuario}
                onChangeText={setUsuario}
                style={styles.input}
                placeholder="Tu usuario"
                placeholderTextColor={PALETTE.secundario}
                textContentType="username"
            />

            <Text style={styles.label}>CONTRASEÑA</Text>
            <TextInput
                accessibilityLabel="Contraseña"
                value={contrasena}
                onChangeText={setContrasena}
                secureTextEntry
                autoCapitalize="none"
                autoCorrect={false}
                style={styles.input}
                placeholder="Contraseña"
                placeholderTextColor={PALETTE.secundario}
                textContentType="password"
                onSubmitEditing={() => void entrar()}
            />

            {!!error && (
                <Text accessibilityRole="alert" style={styles.error}>
                    {error}
                </Text>
            )}

            <Boton
                titulo="Iniciar sesión"
                variante="primario"
                cargando={cargando}
                textoCargando={buscandoServidor ? 'Buscando el servidor…' : 'Entrando…'}
                onPress={() => void entrar()}
                estilo={styles.boton}
            />

            <Text style={styles.nota}>
                La app encuentra el servidor de la biblioteca sola: solo tiene que estar
                encendido y en la misma red Wi-Fi que el teléfono. No hay que escribir
                ninguna dirección.
            </Text>
            <Text style={styles.nota}>
                ¿Olvidaste tu contraseña? Pide al personal de la biblioteca que la
                restablezca.
            </Text>
        </ScrollView>
    );
}

const styles = StyleSheet.create({
    contenido: { padding: 20, paddingBottom: 45 },
    volver: { alignSelf: 'flex-start', paddingVertical: 6, paddingRight: 12 },
    volverTexto: { color: PALETTE.acento, fontWeight: '700' },
    titulo: { fontSize: 25, fontWeight: '800', color: PALETTE.principal, marginTop: 10 },
    ayuda: { color: PALETTE.secundario, lineHeight: 22, marginTop: 10 },
    label: { fontWeight: '800', color: PALETTE.principal, marginTop: 23, marginBottom: 10 },
    input: {
        backgroundColor: PALETTE.superficie,
        borderWidth: 1,
        borderColor: PALETTE.borde,
        borderRadius: 10,
        padding: 13,
        color: PALETTE.principal,
    },
    error: { color: PALETTE.error, marginTop: 15, fontWeight: '700' },
    // El aspecto lo aporta <Boton>; aquí solo la separación.
    boton: { marginTop: 22 },
    nota: { color: PALETTE.secundario, marginTop: 18, lineHeight: 21, fontSize: 13 },
});
