import { router } from 'expo-router';
import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { Boton } from '../components/Boton';
import { urlApiActual, urlGuardada } from '../infra/http/servidor';
import { buscarEnRed, guardarServidor, probarServidor, restablecerServidor } from '../infra/http/servidorLocal';
import { PALETTE } from '../theme/palette';
import { direccionCorta, normalizarUrlServidor, PUERTO_POR_DEFECTO } from '../utils/servidor';

/**
 * Ruta /servidor : dirección del backend (bloque 14, oculta desde el bloque 16).
 *
 * Ya NO se enlaza desde ninguna pantalla: el usuario no debe escribir IPs.
 * `AuthContext.iniciarSesion` busca el backend solo antes de mandar las
 * credenciales. Esta pantalla queda como salida de emergencia (mantener pulsado
 * «BIBLIOSMART» en la bienvenida) por si una red del aula bloquea el escaneo.
 */
export default function ServidorScreen() {
    const [actual, setActual] = useState(() => urlApiActual());
    const [direccion, setDireccion] = useState(() => direccionCorta(urlApiActual()));
    const [mensaje, setMensaje] = useState('');
    const [error, setError] = useState('');
    const [ocupado, setOcupado] = useState<'buscar' | 'probar' | null>(null);

    function aplicar(url: string, texto: string) {
        setActual(url);
        setDireccion(direccionCorta(url));
        setMensaje(texto);
        setError('');
    }

    async function buscar() {
        setOcupado('buscar');
        setMensaje('');
        setError('');
        try {
            const encontrada = await buscarEnRed();
            if (!encontrada) {
                setError(
                    'No encontré el backend en esta red. Comprueba que la PC y el teléfono ' +
                    'estén en la misma Wi-Fi, que el backend esté arrancado y que el Firewall ' +
                    'de Windows permita el puerto ' + PUERTO_POR_DEFECTO + '.',
                );
                return;
            }
            aplicar(await guardarServidor(encontrada), 'Servidor encontrado y guardado.');
        } catch (e) {
            setError(e instanceof Error ? e.message : 'No se pudo buscar el servidor.');
        } finally {
            setOcupado(null);
        }
    }

    async function probarYGuardar() {
        setMensaje('');
        setError('');
        const normalizada = normalizarUrlServidor(direccion);
        if (!normalizada) {
            setError('Dirección no válida. Escribe algo como 192.168.1.12:8080');
            return;
        }
        setOcupado('probar');
        try {
            if (!(await probarServidor(normalizada))) {
                setError(
                    `No respondió ${direccionCorta(normalizada)}. Revisa que el backend esté ` +
                    'arrancado, que el puerto sea el correcto y que el Firewall lo permita.',
                );
                return;
            }
            aplicar(await guardarServidor(normalizada), 'Dirección comprobada y guardada.');
        } catch (e) {
            setError(e instanceof Error ? e.message : 'No se pudo guardar la dirección.');
        } finally {
            setOcupado(null);
        }
    }

    async function usarFabrica() {
        await restablecerServidor();
        aplicar(urlApiActual(), 'Se volvió a la dirección de fábrica del .env.');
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
                <Text style={styles.volverTexto}>← Volver</Text>
            </Pressable>

            <Text style={styles.titulo}>Servidor</Text>
            <Text style={styles.ayuda}>
                Pantalla de emergencia. Normalmente la app encuentra el servidor sola
                antes de iniciar sesión; usa esto solo si una red bloquea la búsqueda.
            </Text>

            <View style={styles.tarjeta}>
                <Text style={styles.etiqueta}>DIRECCIÓN ACTIVA</Text>
                <Text style={styles.direccion}>{direccionCorta(actual)}</Text>
                <Text style={styles.detalle}>{actual}</Text>
                <View style={[styles.insignia, urlGuardada() ? styles.insigniaOk : styles.insigniaNeutra]}>
                    <Text style={[styles.insigniaTexto, urlGuardada() ? styles.insigniaTextoOk : styles.insigniaTextoNeutro]}>
                        {urlGuardada() ? 'Guardada en este teléfono' : 'Valor de fábrica (.env)'}
                    </Text>
                </View>
            </View>

            <Boton
                titulo="Buscar en mi red"
                cargando={ocupado === 'buscar'}
                textoCargando="Buscando en la red…"
                disabled={ocupado !== null}
                accessibilityLabel="Buscar el servidor en mi red"
                onPress={() => void buscar()}
                estilo={styles.boton}
            />

            <Text style={styles.seccion}>O ESCRÍBELA A MANO</Text>
            <TextInput
                accessibilityLabel="Dirección del servidor"
                value={direccion}
                onChangeText={setDireccion}
                autoCapitalize="none"
                autoCorrect={false}
                keyboardType="url"
                placeholder={`192.168.1.12:${PUERTO_POR_DEFECTO}`}
                placeholderTextColor={PALETTE.secundario}
                style={styles.input}
            />
            <Boton
                titulo="Probar y guardar"
                variante="secundario"
                cargando={ocupado === 'probar'}
                textoCargando="Comprobando…"
                disabled={ocupado !== null}
                onPress={() => void probarYGuardar()}
                estilo={styles.botonSecundario}
            />

            {!!mensaje && <Text accessibilityRole="alert" style={styles.exito}>{mensaje}</Text>}
            {!!error && <Text accessibilityRole="alert" style={styles.error}>{error}</Text>}

            <Pressable accessibilityRole="button" onPress={() => void usarFabrica()} style={styles.enlace}>
                <Text style={styles.enlaceTexto}>Volver a la dirección de fábrica</Text>
            </Pressable>

            <Text style={styles.nota}>
                Para que funcione: el teléfono y la PC en la misma Wi-Fi (no la red de
                invitados), el backend arrancado en el puerto {PUERTO_POR_DEFECTO} y el
                Firewall de Windows permitiéndolo en red privada. La búsqueda tarda unos
                segundos porque prueba las direcciones de la subred.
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
    tarjeta: {
        backgroundColor: PALETTE.superficie,
        borderRadius: 14,
        borderWidth: 1,
        borderColor: PALETTE.borde,
        padding: 16,
        marginTop: 20,
    },
    etiqueta: { color: PALETTE.secundario, fontSize: 11, fontWeight: '800', letterSpacing: 1 },
    direccion: { color: PALETTE.principal, fontSize: 22, fontWeight: '800', marginTop: 8 },
    detalle: { color: PALETTE.secundario, fontSize: 12, marginTop: 4 },
    insignia: { alignSelf: 'flex-start', borderRadius: 20, paddingHorizontal: 10, paddingVertical: 4, marginTop: 10 },
    insigniaOk: { backgroundColor: PALETTE.acentoClaro },
    insigniaNeutra: { backgroundColor: PALETTE.inactivoClaro },
    insigniaTexto: { fontSize: 11, fontWeight: '800' },
    insigniaTextoOk: { color: PALETTE.acento },
    insigniaTextoNeutro: { color: PALETTE.inactivo },
    // El aspecto lo aporta <Boton>; aquí solo la separación superior.
    boton: { marginTop: 18 },
    botonSecundario: { marginTop: 10 },
    seccion: {
        marginTop: 26,
        marginBottom: 10,
        fontWeight: '800',
        color: PALETTE.principal,
        fontSize: 12,
        letterSpacing: 1,
    },
    input: {
        backgroundColor: PALETTE.superficie,
        borderWidth: 1,
        borderColor: PALETTE.borde,
        borderRadius: 10,
        padding: 13,
        color: PALETTE.principal,
    },
    exito: { color: PALETTE.acento, marginTop: 16, fontWeight: '700' },
    error: { color: PALETTE.error, marginTop: 16, fontWeight: '700', lineHeight: 21 },
    enlace: { alignSelf: 'center', padding: 10, marginTop: 12 },
    enlaceTexto: { color: PALETTE.secundario, fontWeight: '700' },
    nota: { color: PALETTE.secundario, marginTop: 22, lineHeight: 21, fontSize: 13 },
});
