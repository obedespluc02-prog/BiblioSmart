import { useCallback, useMemo, useState } from 'react';
import { Link } from 'expo-router';
import { Alert, FlatList, Pressable, StyleSheet, Text, View } from 'react-native';
import { EstadoLista } from '../../../components/EstadoLista';
import { PieDeLista } from '../../../components/PieDeLista';
import { ReturnButton } from '../../../components/ReturnButton';
import { useListaPaginada } from '../../../hooks/useListaPaginada';
import { sancionesApi, type SancionDto } from '../../../infra/http/sancionesApi';
import { PALETTE } from '../../../theme/palette';

const TAMANO = 30;

/**
 * Ruta /remoto/sanciones : gestión de sanciones del personal.
 *
 *   GET   /api/sanciones                -> todas, paginadas (BIBLIOTECARIO/ADMINISTRADOR)
 *   POST  /api/sanciones                -> alta manual (pantalla /nuevo)
 *   PATCH /api/sanciones/{id}/finalizar -> marca CUMPLIDA y desbloquea préstamos
 *
 * Las sanciones con mora las crea el backend al devolver; el personal también
 * puede registrar una a mano. Un lector con una sanción ACTIVA no puede tomar
 * préstamos (el backend responde 400).
 * Bloque 12: la tabla se pagina; el recuadro de ACTIVAS resume la página cargada.
 */
export default function SancionesRemotas() {
    const [ocupadoId, setOcupadoId] = useState<number | null>(null);
    const lista = useListaPaginada<SancionDto>(
        (page, size) => sancionesApi.listarPagina(page, size),
        { tamano: TAMANO },
    );

    const activas = useMemo(
        () => lista.items.filter(sancion => sancion.estado === 'ACTIVA'),
        [lista.items],
    );

    const finalizar = useCallback(async (sancion: SancionDto) => {
        setOcupadoId(sancion.id);
        try {
            await sancionesApi.finalizar(sancion.id);
            Alert.alert(
                'Sanción finalizada',
                `El lector ${sancion.nroLector} ya puede volver a tomar préstamos.`,
            );
            await lista.recargar();
        } catch (e) {
            Alert.alert('No se pudo finalizar', e instanceof Error ? e.message : 'Error inesperado');
        } finally {
            setOcupadoId(null);
        }
    }, [lista]);

    function confirmarFinalizar(sancion: SancionDto) {
        Alert.alert(
            'Finalizar sanción',
            `¿Marcar como CUMPLIDA la sanción de ${sancion.nroLector}? «${sancion.motivo}»`,
            [
                { text: 'Cancelar', style: 'cancel' },
                { text: 'Finalizar', onPress: () => void finalizar(sancion) },
            ],
        );
    }

    return <FlatList
        contentContainerStyle={styles.contenido}
        data={lista.items}
        keyExtractor={item => String(item.id)}
        refreshing={lista.refrescando}
        onRefresh={() => void lista.recargar()}
        ListHeaderComponent={<View>
            <ReturnButton destinoSiNoHayHistorial="/remoto" />
            <Text style={styles.titulo}>Sanciones</Text>
            <Text style={styles.ayuda}>
                El backend crea una sanción automática cuando un préstamo se devuelve
                con mora, con su multa calculada por día de retraso. El personal también
                puede registrarla a mano y fijar el importe. Mientras esté ACTIVA, el
                lector no puede tomar préstamos. Finalizarla es la decisión del personal.
            </Text>

            <Link href="/remoto/sanciones/nuevo" asChild>
                <Pressable style={styles.boton} accessibilityRole="link">
                    <Text style={styles.blanco}>+ Registrar sanción manual</Text>
                </Pressable>
            </Link>

            <Pressable
                accessibilityRole="button"
                onPress={() => void lista.recargar()}
                style={styles.secundario}
            >
                <Text style={styles.recargar}>Recargar ↻</Text>
            </Pressable>

            <EstadoLista
                cargando={lista.cargando}
                error={lista.error}
                hayDatos={lista.items.length > 0}
                onReintentar={() => void lista.recargar()}
                vacio="No hay sanciones registradas. Se crean al devolver un préstamo vencido o a mano desde «Registrar sanción manual»."
            />

            {activas.length > 0 && <View style={styles.alertaCaja}>
                <Text style={styles.alertaTitulo}>Activas en esta página ({activas.length})</Text>
                {activas.map(item => <Text key={item.id} style={styles.alertaTexto}>
                    · {item.nroLector} · {item.motivo}
                </Text>)}
            </View>}

            {lista.total > 0 && <Text style={styles.seccion}>
                Todas las sanciones ({lista.total})
            </Text>}
        </View>}
        renderItem={({ item }) => <View style={[
            styles.tarjeta,
            item.estado === 'ACTIVA' && styles.tarjetaActiva,
        ]}>
            <Text style={styles.nombre}>{item.nroLector}</Text>
            <Text style={styles.dato}>{item.motivo}</Text>
            <Text style={styles.dato}>
                {item.fechaInicio} → {item.fechaFinal ?? 'sin fecha de fin'} · {item.estado}
            </Text>
            <Text style={styles.dato}>
                {item.monto > 0 ? `Multa: $ ${item.monto.toFixed(2)}` : 'Sin multa (solo bloqueo)'}
            </Text>
            {item.estado === 'ACTIVA' && <Pressable
                accessibilityRole="button"
                disabled={ocupadoId === item.id}
                onPress={() => confirmarFinalizar(item)}
                style={[styles.accion, ocupadoId === item.id && styles.deshabilitado]}
            >
                <Text style={styles.accionBlanco}>
                    {ocupadoId === item.id ? 'Finalizando…' : 'Finalizar sanción'}
                </Text>
            </Pressable>}
        </View>}
        ListFooterComponent={<PieDeLista
            cargados={lista.items.length}
            total={lista.total}
            tamano={TAMANO}
            cargandoMas={lista.cargandoMas}
            onCargarMas={() => void lista.cargarMas()}
        />}
    />;
}

const styles = StyleSheet.create({
    contenido: { padding: 18, paddingBottom: 45 },
    titulo: { fontSize: 23, fontWeight: '800', color: PALETTE.principal },
    ayuda: { color: PALETTE.secundario, lineHeight: 21, marginTop: 10 },
    secundario: { marginVertical: 12, alignSelf: 'flex-start', paddingVertical: 4 },
    boton: { backgroundColor: PALETTE.acento, borderRadius: 12, padding: 15, marginTop: 15 },
    blanco: { color: PALETTE.superficie, fontWeight: '800', textAlign: 'center' },
    recargar: { color: PALETTE.acento, fontWeight: '800' },
    alertaCaja: {
        backgroundColor: PALETTE.error,
        borderRadius: 12,
        padding: 13,
        marginBottom: 6,
    },
    alertaTitulo: { color: PALETTE.superficie, fontWeight: '800' },
    alertaTexto: { color: PALETTE.superficie, fontSize: 12, marginTop: 4 },
    seccion: { marginTop: 18, marginBottom: 6, fontWeight: '800', color: PALETTE.principal, fontSize: 16 },
    tarjeta: {
        backgroundColor: PALETTE.superficie,
        borderWidth: 1,
        borderColor: PALETTE.borde,
        borderRadius: 12,
        padding: 14,
        marginVertical: 6,
    },
    tarjetaActiva: { borderColor: PALETTE.error, borderWidth: 2 },
    nombre: { fontSize: 16, color: PALETTE.principal, fontWeight: '800' },
    dato: { color: PALETTE.secundario, fontSize: 12, marginTop: 4 },
    accion: { marginTop: 12, borderRadius: 10, padding: 12, backgroundColor: PALETTE.acento },
    accionBlanco: { color: PALETTE.superficie, fontWeight: '800', textAlign: 'center' },
    deshabilitado: { opacity: 0.5 },
});
