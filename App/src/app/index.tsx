import { Image } from 'expo-image';
import { router } from 'expo-router';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Boton } from '../components/Boton';
import { useAuth } from '../state/AuthContext';
import { PALETTE } from '../theme/palette';

const FOTO_BIENVENIDA = require('../../assets/images/bienvenida-biblioteca.jpg');

/**
 * Ruta / : bienvenida pública.
 *
 * Es la única pantalla que se ve sin sesión. Desde aquí se entra a /login y,
 * tras autenticarse, la app abre directamente el área remota (/remoto).
 * No hay datos locales ni CRUD en memoria: todo pasa por la API.
 */
export default function Bienvenida() {
    const { token, perfil, cargando, cerrarSesion } = useAuth();

    return (
        <SafeAreaView style={styles.pantalla} edges={['top']}>
            <ScrollView style={styles.scroll} contentContainerStyle={styles.contenido}>
                <View style={styles.hero}>
                    <Image
                        source={FOTO_BIENVENIDA}
                        style={styles.heroFoto}
                        contentFit="cover"
                        contentPosition="right"
                        accessible={false}
                    />
                    <View style={styles.heroVelo} />
                    <Pressable
                        accessible={false}
                        delayLongPress={1500}
                        onLongPress={() => router.push('/servidor')}
                    >
                        <Text style={styles.marca}>BIBLIOSMART</Text>
                    </Pressable>
                    <Text style={styles.titulo}>Tu biblioteca,{'\n'}en el bolsillo.</Text>
                    <Text style={styles.heroTexto}>
                        Consulta el catálogo, revisa tus movimientos y gestiona la
                        biblioteca desde el teléfono.
                    </Text>
                </View>

                {cargando ? (
                    <View style={styles.cargando}>
                        <ActivityIndicator size="large" color={PALETTE.acento} />
                    </View>
                ) : token ? (
                    <View>
                        <Text style={styles.saludo}>
                            Hola{perfil ? `, ${perfil.nombreCompleto}` : ''}.
                        </Text>
                        <Text style={styles.sesion}>
                            Tu sesión sigue activa
                            {perfil ? ` como ${perfil.rol}` : ''}.
                        </Text>
                        <Boton
                            titulo="Entrar a la biblioteca"
                            variante="primario"
                            onPress={() => router.push('/remoto')}
                            estilo={styles.boton}
                        />
                        <Boton
                            titulo="Cerrar sesión"
                            variante="secundario"
                            onPress={() => void cerrarSesion()}
                            estilo={styles.botonSecundario}
                        />
                    </View>
                ) : (
                    <View>
                        <Boton
                            titulo="Iniciar sesión"
                            variante="primario"
                            onPress={() => router.push('/login')}
                            estilo={styles.boton}
                        />
                        <Text style={styles.nota}>
                            Las cuentas las crea el personal de la biblioteca. Si aún no
                            tienes una, pídela en el mostrador.
                        </Text>
                    </View>
                )}

                <Text style={styles.pie}>BiblioSmart · Gestión bibliotecaria</Text>
            </ScrollView>
        </SafeAreaView>
    );
}

const styles = StyleSheet.create({
    pantalla: { flex: 1, backgroundColor: PALETTE.principal },
    scroll: { flex: 1, backgroundColor: PALETTE.fondo },
    // Sin la sección «Qué puedes hacer» el bloque es corto: flexGrow + center
    // lo deja centrado en vertical en vez de amontonado arriba.
    contenido: { padding: 20, paddingBottom: 45, flexGrow: 1, justifyContent: 'center' },
    hero: {
        backgroundColor: PALETTE.principal,
        borderRadius: 20,
        padding: 24,
        overflow: 'hidden',
    },
    // Banner de fondo: se recorta con cover y se ancla a la derecha para que
    // se vea la pila de libros; el velo oscuro mantiene el texto legible.
    heroFoto: {
        position: 'absolute',
        top: 0,
        right: 0,
        bottom: 0,
        left: 0,
    },
    heroVelo: {
        position: 'absolute',
        top: 0,
        right: 0,
        bottom: 0,
        left: 0,
        backgroundColor: 'rgba(18, 52, 81, 0.62)',
    },
    marca: {
        color: PALETTE.acentoClaro,
        fontSize: 12,
        fontWeight: '800',
        letterSpacing: 2,
    },
    titulo: {
        color: PALETTE.superficie,
        fontSize: 30,
        fontWeight: '800',
        marginTop: 10,
        lineHeight: 37,
    },
    heroTexto: {
        color: PALETTE.acentoClaro,
        marginTop: 12,
        lineHeight: 22,
    },
    cargando: { paddingVertical: 30 },
    saludo: {
        marginTop: 24,
        fontSize: 21,
        fontWeight: '800',
        color: PALETTE.principal,
    },
    sesion: { marginTop: 6, color: PALETTE.secundario, lineHeight: 21 },
    // El aspecto del botón lo aporta <Boton>; aquí solo la separación.
    boton: { marginTop: 20 },
    botonSecundario: { marginTop: 10 },
    nota: { marginTop: 16, color: PALETTE.secundario, lineHeight: 21, fontSize: 13 },
    pie: {
        marginTop: 30,
        textAlign: 'center',
        color: PALETTE.secundario,
        fontSize: 12,
    },
});
