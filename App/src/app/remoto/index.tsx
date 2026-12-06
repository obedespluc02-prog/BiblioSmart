import { router, useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { ActivityIndicator, Alert, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Boton } from '../../components/Boton';
import { IconoRol } from '../../components/IconoRol';
import { MetricCard } from '../../components/MetricCard';
import { ReturnButton } from '../../components/ReturnButton';
import { dashboardApi, type ResumenDto } from '../../infra/http/dashboardApi';
import { useAuth } from '../../state/AuthContext';
import { PALETTE } from '../../theme/palette';

/**
 * Ruta /remoto : centro del área con persistencia real (Spring Boot + PostgreSQL).
 *
 * El perfil viene de AuthContext (GET /api/auth/me, cargado al iniciar sesión).
 * El menú se construye por NECESIDAD del rol, no por lo que la API permite:
 *   - LECTOR: catálogo de libros (consulta) y sus propios movimientos.
 *   - BIBLIOTECARIO: circulación, catálogo y personas.
 *   - ADMINISTRADOR: además, roles y laboratorio.
 * Los contadores de GET /api/dashboard son datos operativos: solo se piden al personal.
 */
export default function AreaRemota() {
    const { cerrarSesion, perfil, esPersonal, esAdministrador, refrescarPerfil } = useAuth();
    const [resumen, setResumen] = useState<ResumenDto | null>(null);
    const [error, setError] = useState('');
    const [cargando, setCargando] = useState(true);
    const [saliendo, setSaliendo] = useState(false);

    const cargar = useCallback(async () => {
        setCargando(true);
        setError('');
        try {
            if (esPersonal) {
                const [, resumenServidor] = await Promise.all([
                    refrescarPerfil(),
                    dashboardApi.resumen(),
                ]);
                setResumen(resumenServidor);
            } else {
                await refrescarPerfil();
                setResumen(null);
            }
        } catch (e) {
            setError(e instanceof Error ? e.message : 'Error inesperado');
        } finally {
            setCargando(false);
        }
    }, [esPersonal, refrescarPerfil]);

    useFocusEffect(useCallback(() => { void cargar(); }, [cargar]));

    async function salir() {
        try {
            setSaliendo(true);
            await cerrarSesion();
            router.replace('/login');
        } catch (e) {
            Alert.alert(
                'Error al cerrar sesión',
                e instanceof Error ? e.message : 'No se pudo borrar el token.',
            );
        } finally {
            setSaliendo(false);
        }
    }

    return <ScrollView contentContainerStyle={styles.contenido}>
        <ReturnButton destinoSiNoHayHistorial="/" />
        <Text style={styles.etiqueta}>BIBLIOTECA ESCOLAR</Text>
        <Text style={styles.titulo}>BiblioSmart</Text>

        {cargando && !perfil && <ActivityIndicator size="large" color={PALETTE.acento} style={styles.cargando} />}
        {!!error && <Text accessibilityRole="alert" style={styles.error}>{error}</Text>}

        {perfil && <View style={styles.tarjetaPerfil}>
            <View style={styles.perfilInfo}>
                <Text style={styles.nombre}>{perfil.nombreCompleto}</Text>
                <Text style={styles.usuario}>@{perfil.username}</Text>
                <View style={styles.rolCaja}>
                    <Text style={styles.rolTexto}>{perfil.rol}</Text>
                </View>
                <Text style={styles.perfilDato}>
                    {perfil.idLector === null
                        ? 'Sin ficha de lector (personal de biblioteca)'
                        : `Lector ${perfil.nroLector}`}
                </Text>
            </View>
            <IconoRol rol={perfil.rol} tamano={92} />
        </View>}

        {esPersonal && resumen && <View>
            <Text style={styles.seccion}>Estado de la biblioteca</Text>
            <View style={styles.filaMetricas}>
                <MetricCard label="Préstamos activos" value={resumen.prestamosActivos} />
                <MetricCard label="Préstamos en mora" value={resumen.prestamosEnMora} />
            </View>
            <View style={styles.filaMetricas}>
                <MetricCard label="Ejemplares disponibles" value={resumen.ejemplaresDisponibles} />
                <MetricCard label="Ejemplares prestados" value={resumen.ejemplaresPrestados} />
            </View>
            <View style={styles.filaMetricas}>
                <MetricCard label="Reservas activas" value={resumen.reservasActivas} />
            </View>
        </View>}

        <Text style={styles.seccion}>Mi cuenta</Text>

        <Boton
            titulo="Mi sesión y mis movimientos →"
            subtitulo="Perfil del token, préstamos, reservas y sanciones"
            variante="oscuro"
            accessibilityRole="link"
            onPress={() => router.push('/remoto/sesion')}
            estilo={styles.botonMenu}
        />

        <Boton
            titulo="Mi cuenta →"
            subtitulo="Cambiar contacto y contraseña"
            variante="suave"
            accessibilityRole="link"
            onPress={() => router.push('/remoto/mi-cuenta')}
            estilo={styles.botonMenu}
        />

        {esPersonal && <View>
            <Text style={styles.seccion}>Circulación</Text>

            <Boton
                titulo="Préstamos →"
                subtitulo="Prestar, devolver, renovar y ver la mora"
                accessibilityRole="link"
                onPress={() => router.push('/remoto/prestamos')}
                estilo={styles.botonMenu}
            />

            <Boton
                titulo="Reservas →"
                subtitulo="Priorizadas, activas y vencidas de todos los lectores"
                accessibilityRole="link"
                onPress={() => router.push('/remoto/reservas')}
                estilo={styles.botonMenu}
            />

            <Boton
                titulo="Sanciones →"
                subtitulo="Ver las sanciones y darlas por cumplidas"
                accessibilityRole="link"
                onPress={() => router.push('/remoto/sanciones')}
                estilo={styles.botonMenu}
            />
        </View>}

        <Text style={styles.seccion}>Catálogo</Text>

        <Boton
            titulo={esPersonal ? 'Libros →' : 'Catálogo de libros →'}
            subtitulo={esPersonal
                ? 'Título, editorial, ISBN y ejemplares'
                : 'Consulta los títulos disponibles antes de reservar'}
            accessibilityRole="link"
            onPress={() => router.push('/remoto/libros')}
            estilo={styles.botonMenu}
        />

        {esPersonal && <View>
            <Boton
                titulo="Autores →"
                subtitulo="Quién escribió cada obra"
                accessibilityRole="link"
                onPress={() => router.push('/remoto/autores')}
                estilo={styles.botonMenu}
            />

            <Boton
                titulo="Editoriales →"
                subtitulo="Entidad padre de la relación 1:N"
                accessibilityRole="link"
                onPress={() => router.push('/remoto/editoriales')}
                estilo={styles.botonMenu}
            />

            <Boton
                titulo="Ejemplares →"
                subtitulo="Volúmenes físicos y cambio de estado"
                accessibilityRole="link"
                onPress={() => router.push('/remoto/ejemplares')}
                estilo={styles.botonMenu}
            />

            <Text style={styles.seccion}>Personas y acceso</Text>

            <Boton
                titulo="Lectores →"
                subtitulo="Fichas de biblioteca: requisito para pedir prestado"
                accessibilityRole="link"
                onPress={() => router.push('/remoto/lectores')}
                estilo={styles.botonMenu}
            />

            <Boton
                titulo="Usuarios →"
                subtitulo="Cuentas que inician sesión, con su rol y estado"
                accessibilityRole="link"
                onPress={() => router.push('/remoto/usuarios')}
                estilo={styles.botonMenu}
            />

            <Text style={styles.seccion}>Recursos</Text>

            <Boton
                titulo="Cámara, galería y fotos →"
                subtitulo="Subir la portada de un libro"
                variante="suave"
                accessibilityRole="link"
                onPress={() => router.push('/remoto/fotos')}
                estilo={styles.botonMenu}
            />
        </View>}

        {esAdministrador && <View>
            <Text style={styles.seccion}>Administración</Text>

            <Boton
                titulo="Roles →"
                subtitulo="LECTOR, BIBLIOTECARIO y ADMINISTRADOR"
                variante="suave"
                accessibilityRole="link"
                onPress={() => router.push('/remoto/roles')}
                estilo={styles.botonMenu}
            />

            <Boton
                titulo="Auditoría →"
                subtitulo="Quién hizo cada cambio, con la fecha y el usuario"
                variante="suave"
                accessibilityRole="link"
                onPress={() => router.push('/remoto/auditoria')}
                estilo={styles.botonMenu}
            />
        </View>}

        {!esPersonal && <Text style={styles.aviso}>
            Como lector puedes consultar el catálogo y tus propios movimientos. Crear y
            editar libros, autores, editoriales, ejemplares, usuarios o roles es tarea del
            personal de biblioteca; si lo intentas por otra vía, el backend responde 403.
        </Text>}

        <Text style={styles.seccion}>Sesión</Text>

        <Boton
            titulo="Cerrar sesión"
            variante="peligro"
            cargando={saliendo}
            textoCargando="Cerrando sesión…"
            onPress={() => void salir()}
            estilo={styles.botonSalir}
        />

        <Text style={styles.pie}>
            Leer requiere sesión; escribir requiere rol BIBLIOTECARIO o ADMINISTRADOR;
            reservar y renovar solo los movimientos propios. Esa matriz la aplica Spring,
            no este menú.
        </Text>
    </ScrollView>;
}

const styles = StyleSheet.create({
    contenido: { padding: 20, paddingBottom: 45 },
    etiqueta: { fontSize: 11, fontWeight: '800', color: PALETTE.acento, marginTop: 6 },
    titulo: { fontSize: 25, fontWeight: '800', color: PALETTE.principal, marginTop: 4 },
    cargando: { marginTop: 22 },
    error: { color: PALETTE.error, marginVertical: 12 },
    tarjetaPerfil: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 12,
        backgroundColor: PALETTE.principal,
        borderRadius: 14,
        padding: 16,
        marginTop: 16,
    },
    perfilInfo: { flex: 1 },
    nombre: { color: PALETTE.superficie, fontSize: 18, fontWeight: '800' },
    usuario: { color: PALETTE.acentoClaro, marginTop: 2 },
    rolCaja: {
        alignSelf: 'flex-start',
        backgroundColor: PALETTE.acento,
        borderRadius: 999,
        paddingHorizontal: 12,
        paddingVertical: 4,
        marginTop: 10,
    },
    rolTexto: { color: PALETTE.superficie, fontWeight: '800', fontSize: 11 },
    perfilDato: { color: PALETTE.acentoClaro, marginTop: 10, fontSize: 12 },
    seccion: {
        marginTop: 24,
        marginBottom: 10,
        fontWeight: '800',
        color: PALETTE.principal,
        fontSize: 16,
    },
    filaMetricas: { flexDirection: 'row', marginBottom: 8 },
    botonMenu: { marginBottom: 9 },
    botonSalir: { marginTop: 16 },
    aviso: { marginTop: 16, color: PALETTE.secundario, lineHeight: 20, fontSize: 13 },
    pie: { marginTop: 18, color: PALETTE.secundario, lineHeight: 21, fontSize: 12 },
});
