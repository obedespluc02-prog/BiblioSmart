import { useEffect, useMemo, useState } from 'react';
import { useRouter } from 'expo-router';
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
import { sancionesApi } from '../../../infra/http/sancionesApi';
import {
    validarSancion,
    type SancionFormErrores,
} from '../../../domain/validaciones';
import { normalizarBusqueda } from '../../../utils/busqueda';
import { PALETTE } from '../../../theme/palette';

/**
 * Ruta /remoto/sanciones/nuevo : alta MANUAL de una sanción (personal).
 *
 *   POST /api/sanciones { idLector, fechaFinal?, motivo } -> 201
 *
 * La sanción automática por mora la crea el backend al devolver. Esta pantalla
 * cubre el otro caso: una decisión del bibliotecario (daño, pérdida, conducta).
 * El estado nace ACTIVA y bloquea nuevos préstamos hasta finalizarla.
 */
export default function NuevaSancionRemota() {
    const router = useRouter();
    const [lectores, setLectores] = useState<LectorDto[]>([]);
    const [consulta, setConsulta] = useState('');
    const [idLector, setIdLector] = useState<number | null>(null);
    const [motivo, setMotivo] = useState('');
    const [fechaFinal, setFechaFinal] = useState('');
    const [monto, setMonto] = useState('');
    const [errores, setErrores] = useState<SancionFormErrores>({});
    const [cargando, setCargando] = useState(true);
    const [guardando, setGuardando] = useState(false);
    const [error, setError] = useState('');

    useEffect(() => {
        let activo = true;
        lectoresApi.listar()
            .then(lista => { if (activo) setLectores(lista); })
            .catch(e => { if (activo) setError(e instanceof Error ? e.message : 'Error inesperado'); })
            .finally(() => { if (activo) setCargando(false); });
        return () => { activo = false; };
    }, []);

    const filtrados = useMemo(() => {
        const terminos = normalizarBusqueda(consulta).split(/\s+/).filter(Boolean);
        if (terminos.length === 0) return lectores;
        return lectores.filter(lector => {
            const texto = normalizarBusqueda(
                `${lector.nroLector} ${lector.nombreCompleto ?? ''} ${lector.username ?? ''}`,
            );
            return terminos.every(termino => texto.includes(termino));
        });
    }, [lectores, consulta]);

    async function guardar() {
        if (guardando) return;
        const limpio = {
            idLector,
            motivo: motivo.trim(),
            fechaFinal: fechaFinal.trim(),
            monto: monto.trim(),
        };
        const encontrados = validarSancion(limpio, lectores.map(lector => lector.id));
        setErrores(encontrados);
        if (Object.keys(encontrados).length > 0 || idLector === null) return;

        setGuardando(true);
        try {
            await sancionesApi.crear({
                idLector,
                motivo: limpio.motivo,
                fechaFinal: limpio.fechaFinal.length > 0 ? limpio.fechaFinal : null,
                monto: limpio.monto.length > 0
                    ? Number(limpio.monto.replace(',', '.'))
                    : 0,
            });
            // Alta -> lista (regla del proyecto).
            if (router.canGoBack()) router.back();
            else router.replace('/remoto/sanciones');
        } catch (e) {
            Alert.alert('No se creó la sanción', e instanceof Error ? e.message : 'Error inesperado');
        } finally {
            setGuardando(false);
        }
    }

    if (cargando) {
        return <View style={styles.centro}>
            <ActivityIndicator size="large" color={PALETTE.acento} />
        </View>;
    }

    return <ScrollView contentContainerStyle={styles.contenido} keyboardShouldPersistTaps="handled">
        {!!error && <Text accessibilityRole="alert" style={styles.error}>{error}</Text>}

        <Text style={styles.etiqueta}>LECTOR SANCIONADO</Text>
        <TextInput
            accessibilityLabel="Buscar lector por número o nombre"
            placeholder="Buscar por LEC-001 o nombre"
            placeholderTextColor={PALETTE.secundario}
            value={consulta}
            onChangeText={setConsulta}
            autoCapitalize="none"
            autoCorrect={false}
            style={styles.entrada}
        />
        {filtrados.length === 0 && <Text style={styles.vacio}>
            Ningún lector coincide con «{consulta.trim()}».
        </Text>}
        {filtrados.map(lector => {
            const elegido = idLector === lector.id;
            return <Pressable
                key={lector.id}
                accessibilityRole="radio"
                accessibilityState={{ selected: elegido }}
                onPress={() => {
                    setIdLector(lector.id);
                    setErrores(actual => ({ ...actual, idLector: undefined }));
                }}
                style={[styles.opcion, elegido && styles.opcionElegida]}
            >
                <Text style={[styles.opcionTitulo, elegido && styles.opcionTituloElegida]}>
                    {lector.nroLector}
                </Text>
                <Text style={styles.opcionDato}>
                    {lector.nombreCompleto ?? 'Sin nombre'} · @{lector.username ?? 'sin usuario'}
                </Text>
            </Pressable>;
        })}
        {errores.idLector && (
            <Text accessibilityRole="alert" style={styles.errorCampo}>{errores.idLector}</Text>
        )}

        <Text style={styles.etiqueta}>MOTIVO</Text>
        <TextInput
            accessibilityLabel="Motivo de la sanción"
            placeholder="Ej.: devolución con daños"
            value={motivo}
            onChangeText={texto => {
                setMotivo(texto);
                if (errores.motivo) setErrores(actual => ({ ...actual, motivo: undefined }));
            }}
            multiline
            numberOfLines={3}
            maxLength={250}
            style={[styles.entrada, styles.area]}
        />
        {errores.motivo && (
            <Text accessibilityRole="alert" style={styles.errorCampo}>{errores.motivo}</Text>
        )}

        <Text style={styles.etiqueta}>FECHA DE FIN (OPCIONAL)</Text>
        <TextInput
            accessibilityLabel="Fecha de fin de la sanción en formato año-mes-día"
            placeholder="AAAA-MM-DD"
            value={fechaFinal}
            onChangeText={texto => {
                setFechaFinal(texto);
                if (errores.fechaFinal) setErrores(actual => ({ ...actual, fechaFinal: undefined }));
            }}
            autoCapitalize="none"
            autoCorrect={false}
            maxLength={10}
            style={styles.entrada}
        />
        {errores.fechaFinal && (
            <Text accessibilityRole="alert" style={styles.errorCampo}>{errores.fechaFinal}</Text>
        )}

        <Text style={styles.etiqueta}>IMPORTE DE LA MULTA (OPCIONAL)</Text>
        <TextInput
            accessibilityLabel="Importe de la multa en pesos"
            placeholder="Ej.: 15.50 (vacío = solo bloqueo)"
            value={monto}
            onChangeText={texto => {
                setMonto(texto);
                if (errores.monto) setErrores(actual => ({ ...actual, monto: undefined }));
            }}
            keyboardType="decimal-pad"
            maxLength={11}
            style={styles.entrada}
        />
        {errores.monto && (
            <Text accessibilityRole="alert" style={styles.errorCampo}>{errores.monto}</Text>
        )}

        <Boton
            titulo="Registrar sanción en PostgreSQL"
            cargando={guardando}
            textoCargando="Guardando…"
            onPress={() => void guardar()}
            estilo={styles.boton}
        />

        <Text style={styles.ayuda}>
            La fecha de inicio la pone el servidor (hoy). Si dejas la fecha de fin vacía,
            la sanción queda ACTIVA hasta que el personal la finalice. Mientras esté
            ACTIVA, el lector no puede tomar préstamos.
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
    },
    area: { minHeight: 90, textAlignVertical: 'top' },
    opcion: {
        backgroundColor: PALETTE.superficie,
        borderWidth: 1,
        borderColor: PALETTE.borde,
        borderRadius: 10,
        padding: 12,
        marginBottom: 8,
    },
    opcionElegida: { borderColor: PALETTE.acento, backgroundColor: PALETTE.acentoClaro },
    opcionTitulo: { color: PALETTE.principal, fontWeight: '800' },
    opcionTituloElegida: { color: PALETTE.acento },
    opcionDato: { color: PALETTE.secundario, fontSize: 12, marginTop: 3 },
    errorCampo: { color: PALETTE.error, marginTop: 5, fontSize: 13 },
    error: { color: PALETTE.error, marginVertical: 8 },
    vacio: { color: PALETTE.secundario, marginBottom: 8 },
    // El aspecto lo aporta <Boton>; aquí solo la separación superior.
    boton: { marginTop: 26 },
    ayuda: { marginTop: 16, color: PALETTE.secundario, lineHeight: 21 },
});
