import { useCallback, useState } from 'react';
import { useFocusEffect } from 'expo-router';
import {
    ActivityIndicator,
    Alert,
    ScrollView,
    StyleSheet,
    Text,
    TextInput,
    View,
} from 'react-native';
import { Boton } from '../../components/Boton';
import { ReturnButton } from '../../components/ReturnButton';
import { lectoresApi } from '../../infra/http/lectoresApi';
import { usuariosApi } from '../../infra/http/usuariosApi';
import { useAuth } from '../../state/AuthContext';
import { PALETTE } from '../../theme/palette';

/**
 * Ruta /remoto/mi-cuenta : autoservicio del usuario conectado (bloque 13).
 *
 *   GET /api/lectores/mio          -> mi ficha (solo si tengo ficha de lector)
 *   PUT /api/lectores/mio          -> cambio mi contacto
 *   PUT /api/usuarios/mio/password -> cambio mi contraseña (exige la actual)
 *
 * El id sale siempre del token: la app nunca envía "el id de quién". El backend
 * comprueba la contraseña actual con BCrypt para que un token robado no pueda
 * quedarse con la cuenta.
 */
export default function MiCuenta() {
    const { perfil, refrescarPerfil } = useAuth();

    const [contacto, setContacto] = useState('');
    const [cargandoFicha, setCargandoFicha] = useState(perfil?.idLector !== null);
    const [errorFicha, setErrorFicha] = useState('');
    const [guardandoContacto, setGuardandoContacto] = useState(false);

    const [passwordActual, setPasswordActual] = useState('');
    const [passwordNueva, setPasswordNueva] = useState('');
    const [passwordRepetida, setPasswordRepetida] = useState('');
    const [errorPassword, setErrorPassword] = useState('');
    const [guardandoPassword, setGuardandoPassword] = useState(false);

    const cargarFicha = useCallback(async () => {
        if (perfil?.idLector === null || perfil === null) {
            setCargandoFicha(false);
            return;
        }
        setCargandoFicha(true);
        setErrorFicha('');
        try {
            const ficha = await lectoresApi.mio();
            setContacto(ficha.datosContacto);
        } catch (e) {
            setErrorFicha(e instanceof Error ? e.message : 'Error inesperado');
        } finally {
            setCargandoFicha(false);
        }
    }, [perfil]);

    useFocusEffect(useCallback(() => { void cargarFicha(); }, [cargarFicha]));

    async function guardarContacto() {
        if (contacto.trim().length === 0) {
            setErrorFicha('Escribe tus datos de contacto.');
            return;
        }
        setGuardandoContacto(true);
        setErrorFicha('');
        try {
            const ficha = await lectoresApi.actualizarContacto(contacto.trim());
            setContacto(ficha.datosContacto);
            Alert.alert('Contacto actualizado', 'Tus datos de contacto se guardaron en el servidor.');
        } catch (e) {
            setErrorFicha(e instanceof Error ? e.message : 'Error inesperado');
        } finally {
            setGuardandoContacto(false);
        }
    }

    function validarPassword(): string | null {
        if (passwordActual.length === 0) return 'Escribe tu contraseña actual.';
        if (passwordNueva.length < 8) return 'La contraseña nueva debe tener al menos 8 caracteres.';
        if (passwordNueva !== passwordRepetida) return 'Las contraseñas nuevas no coinciden.';
        if (passwordNueva === passwordActual) return 'La contraseña nueva debe ser distinta de la actual.';
        return null;
    }

    async function cambiarPassword() {
        const problema = validarPassword();
        if (problema) {
            setErrorPassword(problema);
            return;
        }
        setGuardandoPassword(true);
        setErrorPassword('');
        try {
            await usuariosApi.cambiarPassword(passwordActual, passwordNueva);
            setPasswordActual('');
            setPasswordNueva('');
            setPasswordRepetida('');
            // El perfil no cambia, pero se refresca por si el servidor actualizó algo.
            await refrescarPerfil().catch(() => undefined);
            Alert.alert('Contraseña actualizada', 'La próxima vez inicia sesión con la contraseña nueva.');
        } catch (e) {
            setErrorPassword(e instanceof Error ? e.message : 'Error inesperado');
        } finally {
            setGuardandoPassword(false);
        }
    }

    return <ScrollView contentContainerStyle={styles.contenido} keyboardShouldPersistTaps="handled">
        <ReturnButton destinoSiNoHayHistorial="/remoto" />
        <Text style={styles.titulo}>Mi cuenta</Text>
        <Text style={styles.ayuda}>
            Aquí solo cambias tus propios datos: el servidor toma tu identidad del
            token. Tu número de lector, tu rol y tu usuario los administra el personal.
        </Text>

        {perfil === null && <ActivityIndicator color={PALETTE.acento} style={styles.cargando} />}

        {perfil !== null && perfil.idLector === null && <View style={styles.avisoCaja}>
            <Text style={styles.avisoTitulo}>Sin ficha de lector</Text>
            <Text style={styles.avisoTexto}>
                Tu usuario gestiona la biblioteca, así que no tiene datos de contacto de
                lector que editar. Puedes cambiar tu contraseña aquí abajo.
            </Text>
        </View>}

        {perfil !== null && perfil.idLector !== null && <View style={styles.tarjeta}>
            <Text style={styles.seccion}>Datos de contacto</Text>
            <Text style={styles.etiqueta}>Ficha {perfil.nroLector}</Text>
            {cargandoFicha
                ? <ActivityIndicator color={PALETTE.acento} style={styles.cargando} />
                : <>
                    <TextInput
                        accessibilityLabel="Datos de contacto"
                        placeholder="Teléfono, correo o dirección"
                        placeholderTextColor={PALETTE.secundario}
                        value={contacto}
                        onChangeText={setContacto}
                        autoCapitalize="none"
                        autoCorrect={false}
                        style={styles.entrada}
                    />
                    {!!errorFicha && (
                        <Text accessibilityRole="alert" style={styles.error}>{errorFicha}</Text>
                    )}
                    <Boton
                        titulo="Guardar contacto"
                        cargando={guardandoContacto}
                        textoCargando="Guardando…"
                        onPress={() => void guardarContacto()}
                    />
                </>}
        </View>}

        <View style={styles.tarjeta}>
            <Text style={styles.seccion}>Cambiar contraseña</Text>
            <Text style={styles.etiqueta}>Se exige la contraseña actual</Text>
            <TextInput
                accessibilityLabel="Contraseña actual"
                placeholder="Contraseña actual"
                placeholderTextColor={PALETTE.secundario}
                value={passwordActual}
                onChangeText={setPasswordActual}
                secureTextEntry
                autoCapitalize="none"
                autoCorrect={false}
                style={styles.entrada}
            />
            <TextInput
                accessibilityLabel="Contraseña nueva"
                placeholder="Contraseña nueva (mínimo 8)"
                placeholderTextColor={PALETTE.secundario}
                value={passwordNueva}
                onChangeText={setPasswordNueva}
                secureTextEntry
                autoCapitalize="none"
                autoCorrect={false}
                style={styles.entrada}
            />
            <TextInput
                accessibilityLabel="Repetir contraseña nueva"
                placeholder="Repite la contraseña nueva"
                placeholderTextColor={PALETTE.secundario}
                value={passwordRepetida}
                onChangeText={setPasswordRepetida}
                secureTextEntry
                autoCapitalize="none"
                autoCorrect={false}
                style={styles.entrada}
            />
            {!!errorPassword && (
                <Text accessibilityRole="alert" style={styles.error}>{errorPassword}</Text>
            )}
            <Boton
                titulo="Cambiar contraseña"
                cargando={guardandoPassword}
                textoCargando="Cambiando…"
                onPress={() => void cambiarPassword()}
            />
        </View>
    </ScrollView>;
}

const styles = StyleSheet.create({
    contenido: { padding: 18, paddingBottom: 55 },
    titulo: { fontSize: 23, fontWeight: '800', color: PALETTE.principal },
    ayuda: { color: PALETTE.secundario, lineHeight: 21, marginTop: 10 },
    cargando: { marginVertical: 16 },
    tarjeta: {
        backgroundColor: PALETTE.superficie,
        borderWidth: 1,
        borderColor: PALETTE.borde,
        borderRadius: 12,
        padding: 16,
        marginTop: 16,
    },
    seccion: { fontWeight: '800', color: PALETTE.principal, fontSize: 16 },
    etiqueta: { color: PALETTE.secundario, fontSize: 12, marginTop: 4, marginBottom: 10 },
    entrada: {
        backgroundColor: PALETTE.fondo,
        borderWidth: 1,
        borderColor: PALETTE.borde,
        borderRadius: 10,
        padding: 12,
        color: PALETTE.principal,
        marginBottom: 10,
    },
    error: { color: PALETTE.error, marginBottom: 10, lineHeight: 20 },
    avisoCaja: {
        marginTop: 16,
        padding: 14,
        borderRadius: 12,
        backgroundColor: PALETTE.inactivoClaro,
        borderWidth: 1,
        borderColor: PALETTE.inactivo,
    },
    avisoTitulo: { fontWeight: '800', color: PALETTE.inactivo },
    avisoTexto: { color: PALETTE.inactivo, marginTop: 6, lineHeight: 20 },
});
