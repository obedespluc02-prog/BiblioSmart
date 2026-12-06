import { useEffect, useMemo, useState } from 'react';
import { useLocalSearchParams, useRouter } from 'expo-router';
import {
    ActivityIndicator,
    Alert,
    Pressable,
    ScrollView,
    StyleSheet,
    Text,
    TextInput,
    View,
} from 'react-native';
import { Boton } from '../../../components/Boton';
import { lectoresApi, type LectorDto } from '../../../infra/http/lectoresApi';
import { ejemplaresApi, type EjemplarDto } from '../../../infra/http/ejemplaresApi';
import { prestamosApi } from '../../../infra/http/prestamosApi';
import { PALETTE } from '../../../theme/palette';

/**
 * Ruta /remoto/prestamos/nuevo : POST real a /api/prestamos.
 *
 * Acepta dos parámetros opcionales para no perder el contexto de una reserva:
 *
 *   ?idLector=N  -> fija ese lector (llega desde su ficha)
 *   ?idLibro=N   -> limita los ejemplares a ese libro (llega desde una reserva
 *                   PRIORIZADA, que ya tiene una copia RESERVADO apartada)
 *
 * Solo se ofrecen lectores con ficha y ejemplares DISPONIBLES o RESERVADOS: un
 * ejemplar RESERVADO sirve para atender la reserva PRIORIZADA de ese mismo lector.
 * Aun así las reglas (máximo 3 activos, sanción ACTIVA, ejemplar ocupado) las
 * vuelve a comprobar el servidor y su `mensaje` se muestra tal cual; la app no las
 * replica.
 */
function numeroPositivo(valor: string | string[] | undefined): number | null {
    const texto = Array.isArray(valor) ? valor[0] : valor;
    if (!texto) return null;
    const numero = Number(texto);
    return Number.isInteger(numero) && numero > 0 ? numero : null;
}

export default function NuevoPrestamoRemoto() {
    const router = useRouter();
    const params = useLocalSearchParams();
    const idLectorFijado = numeroPositivo(params.idLector);
    const idLibroFijado = numeroPositivo(params.idLibro);
    const desdeReserva = idLectorFijado !== null && idLibroFijado !== null;

    const [lectores, setLectores] = useState<LectorDto[]>([]);
    const [ejemplares, setEjemplares] = useState<EjemplarDto[]>([]);
    const [idLector, setIdLector] = useState<number | null>(null);
    const [idEjemplar, setIdEjemplar] = useState<number | null>(null);
    const [filtroLibro, setFiltroLibro] = useState('');
    const [cargando, setCargando] = useState(true);
    const [guardando, setGuardando] = useState(false);
    const [error, setError] = useState('');

    useEffect(() => {
        let activo = true;
        Promise.all([lectoresApi.listar(), ejemplaresApi.listar()])
            .then(([fichas, volumenes]) => {
                if (!activo) return;
                setLectores(fichas);
                const copias = volumenes.filter(
                    e => e.estado === 'DISPONIBLE' || e.estado === 'RESERVADO',
                );
                setEjemplares(copias);

                // Contexto de reserva: deja elegido al lector y al ejemplar apartado.
                if (idLectorFijado !== null) {
                    const ficha = fichas.find(f => f.id === idLectorFijado);
                    if (!ficha) return;
                    setIdLector(ficha.id);
                    const delLibro = idLibroFijado === null
                        ? copias
                        : copias.filter(e => e.idLibro === idLibroFijado);
                    const apartada = delLibro.find(e => e.estado === 'RESERVADO');
                    if (apartada) setIdEjemplar(apartada.id);
                    else if (delLibro.length === 1) setIdEjemplar(delLibro[0].id);
                }
            })
            .catch(e => {
                if (activo) setError(e instanceof Error ? e.message : 'Error inesperado');
            })
            .finally(() => {
                if (activo) setCargando(false);
            });
        return () => { activo = false; };
    }, [idLectorFijado, idLibroFijado]);

    const disponibles = useMemo(() => {
        const texto = filtroLibro.trim().toLowerCase();
        if (!texto) return ejemplares;
        return ejemplares.filter(e =>
            e.tituloLibro.toLowerCase().includes(texto) || e.codigo.toLowerCase().includes(texto),
        );
    }, [ejemplares, filtroLibro]);

    const lectorFijado = idLectorFijado === null
        ? null
        : lectores.find(lector => lector.id === idLectorFijado) ?? null;

    const ejemplaresVisibles = idLibroFijado === null
        ? disponibles
        : ejemplares.filter(e => e.idLibro === idLibroFijado);

    const tituloDelLibro = idLibroFijado === null
        ? ''
        : ejemplares.find(e => e.idLibro === idLibroFijado)?.tituloLibro
            ?? `Libro #${idLibroFijado}`;

    async function guardar() {
        if (guardando) return;
        if (idLector === null || idEjemplar === null) {
            Alert.alert('Faltan datos', 'Elige un lector con ficha y un ejemplar disponible.');
            return;
        }
        setGuardando(true);
        setError('');
        try {
            await prestamosApi.registrar(idLector, idEjemplar);
            // Alta -> lista (o la reserva de origen), sin duplicarla en el historial.
            if (router.canGoBack()) router.back();
            else router.replace('/remoto/prestamos');
        } catch (e) {
            Alert.alert('No se registró', e instanceof Error ? e.message : 'Error inesperado');
        } finally {
            setGuardando(false);
        }
    }

    if (cargando) {
        return <View style={styles.centro}><ActivityIndicator size="large" color={PALETTE.acento} /></View>;
    }

    return <ScrollView contentContainerStyle={styles.contenido} keyboardShouldPersistTaps="handled">
        {!!error && <Text accessibilityRole="alert" style={styles.error}>{error}</Text>}

        {desdeReserva && <View style={styles.avisoReserva}>
            <Text style={styles.avisoTitulo}>Préstamo de una reserva</Text>
            <Text style={styles.avisoTexto}>
                {tituloDelLibro} · reserva de {lectorFijado?.nroLector ?? `lector #${idLectorFijado}`}.
                El lector y la copia apartada ya vienen elegidos: revisa y confirma.
                Si entregas otra copia del mismo libro también sirve: la reserva queda
                atendida y la copia apartada se libera.
            </Text>
        </View>}

        <Text style={styles.etiqueta}>1. LECTOR CON FICHA</Text>
        {lectorFijado !== null
            ? <View style={[styles.opcion, styles.opcionElegida]}>
                <Text style={[styles.opcionTitulo, styles.opcionTituloElegida]}>
                    {lectorFijado.nroLector} · {lectorFijado.nombreCompleto ?? 'Sin usuario'}
                </Text>
                <Text style={styles.opcionDato}>
                    {lectorFijado.username ? `@${lectorFijado.username}` : 'Sin usuario vinculado'}
                    {' · #'}{lectorFijado.id}
                </Text>
                <Text style={styles.opcionNota}>
                    Lector fijado por la reserva. Para prestar a otra persona, vuelve a Préstamos.
                </Text>
            </View>
            : <>
                {lectores.length === 0 && (
                    <Text style={styles.vacio}>
                        No hay fichas de lector. Crea un usuario y después su ficha en Personas.
                    </Text>
                )}
                {lectores.map(lector => {
                    const elegido = idLector === lector.id;
                    return <Pressable
                        key={lector.id}
                        accessibilityRole="radio"
                        accessibilityState={{ selected: elegido }}
                        onPress={() => setIdLector(lector.id)}
                        style={[styles.opcion, elegido && styles.opcionElegida]}
                    >
                        <Text style={[styles.opcionTitulo, elegido && styles.opcionTituloElegida]}>
                            {lector.nroLector} · {lector.nombreCompleto ?? 'Sin usuario'}
                        </Text>
                        <Text style={styles.opcionDato}>
                            {lector.username ? `@${lector.username}` : 'Sin usuario vinculado'} · #{lector.id}
                        </Text>
                    </Pressable>;
                })}
            </>}

        <Text style={styles.etiqueta}>
            {idLibroFijado === null
                ? '2. EJEMPLAR DISPONIBLE O RESERVADO'
                : '2. EJEMPLAR DEL LIBRO RESERVADO'}
        </Text>
        {idLibroFijado === null && <TextInput
            accessibilityLabel="Filtrar ejemplares por libro o código"
            placeholder="Filtrar por título o código…"
            value={filtroLibro}
            onChangeText={setFiltroLibro}
            style={styles.entrada}
        />}
        {ejemplares.length === 0 && (
            <Text style={styles.vacio}>
                No hay ejemplares DISPONIBLES ni RESERVADOS. Crea un ejemplar o devuelve uno prestado.
            </Text>
        )}
        {ejemplares.length > 0 && ejemplaresVisibles.length === 0 && (
            <Text style={styles.vacio}>
                {idLibroFijado === null
                    ? 'Ningún ejemplar coincide con el filtro.'
                    : 'Este libro no tiene ejemplares disponibles ni reservados en este momento: la reserva no se puede atender todavía.'}
            </Text>
        )}
        {ejemplaresVisibles.map(ejemplar => {
            const elegido = idEjemplar === ejemplar.id;
            return <Pressable
                key={ejemplar.id}
                accessibilityRole="radio"
                accessibilityState={{ selected: elegido }}
                onPress={() => setIdEjemplar(ejemplar.id)}
                style={[styles.opcion, elegido && styles.opcionElegida]}
            >
                <Text style={[styles.opcionTitulo, elegido && styles.opcionTituloElegida]}>
                    {ejemplar.tituloLibro}
                </Text>
                <Text style={styles.opcionDato}>{ejemplar.codigo} · {ejemplar.estado} · #{ejemplar.id}</Text>
                {ejemplar.estado === 'RESERVADO' && <Text style={styles.opcionAviso}>
                    Apartado: solo se presta al lector con la reserva priorizada de este libro.
                </Text>}
            </Pressable>;
        })}

        <Boton
            titulo={desdeReserva ? 'Registrar préstamo de la reserva' : 'Registrar préstamo'}
            cargando={guardando}
            textoCargando="Registrando…"
            disabled={idLector === null || idEjemplar === null}
            onPress={() => void guardar()}
            estilo={styles.boton}
        />

        <Text style={styles.ayuda}>
            El backend comprueba el máximo de 3 préstamos activos, que no haya una sanción
            ACTIVA y que el ejemplar siga libre. Un ejemplar RESERVADO solo se presta al
            lector con la reserva priorizada de ese libro. Si el lector tiene una reserva
            en curso de este libro, el préstamo la marca ATENDIDA aunque entregues otra
            copia: la copia apartada se libera o pasa a la siguiente reserva en espera.
            Si algo falla, verás su mensaje.
        </Text>
    </ScrollView>;
}

const styles = StyleSheet.create({
    contenido: { padding: 18, paddingBottom: 55 },
    centro: { flex: 1, justifyContent: 'center', alignItems: 'center' },
    etiqueta: { fontWeight: '800', color: PALETTE.principal, marginTop: 18, marginBottom: 8 },
    entrada: {
        backgroundColor: PALETTE.superficie,
        padding: 13,
        borderWidth: 1,
        borderColor: PALETTE.borde,
        borderRadius: 10,
        color: PALETTE.principal,
        marginBottom: 8,
    },
    opcion: {
        backgroundColor: PALETTE.superficie,
        borderWidth: 1,
        borderColor: PALETTE.borde,
        borderRadius: 10,
        padding: 12,
        marginBottom: 8,
    },
    opcionElegida: { borderColor: PALETTE.acento, backgroundColor: PALETTE.acentoClaro },
    opcionTitulo: { color: PALETTE.principal, fontWeight: '700' },
    opcionTituloElegida: { color: PALETTE.acento },
    opcionDato: { color: PALETTE.secundario, fontSize: 12, marginTop: 4 },
    opcionAviso: { color: PALETTE.error, fontSize: 11, marginTop: 4 },
    opcionNota: { color: PALETTE.secundario, fontSize: 11, marginTop: 6, lineHeight: 16 },
    avisoReserva: {
        backgroundColor: PALETTE.acentoClaro,
        borderWidth: 1,
        borderColor: PALETTE.acento,
        borderRadius: 12,
        padding: 13,
        marginBottom: 4,
    },
    avisoTitulo: { color: PALETTE.acento, fontWeight: '800', marginBottom: 4 },
    avisoTexto: { color: PALETTE.principal, lineHeight: 20, fontSize: 13 },
    // El aspecto lo aporta <Boton>; aquí solo la separación superior.
    boton: { marginTop: 22 },
    error: { color: PALETTE.error, marginVertical: 8 },
    vacio: { color: PALETTE.secundario, marginBottom: 10, lineHeight: 20 },
    ayuda: { marginTop: 15, color: PALETTE.secundario, lineHeight: 21 },
});
