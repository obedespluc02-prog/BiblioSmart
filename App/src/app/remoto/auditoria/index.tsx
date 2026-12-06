import { FlatList, Pressable, StyleSheet, Text, View } from 'react-native';
import { EstadoLista } from '../../../components/EstadoLista';
import { PieDeLista } from '../../../components/PieDeLista';
import { ReturnButton } from '../../../components/ReturnButton';
import { useListaPaginada } from '../../../hooks/useListaPaginada';
import { auditoriasApi, type AuditoriaDto } from '../../../infra/http/auditoriasApi';
import { PALETTE } from '../../../theme/palette';

const TAMANO = 50;

/** `2026-12-03T23:01:42.123` -> `2026-12-03 23:01` (sin librerías de fechas). */
function fechaCorta(valor: string): string {
    if (!valor) return '—';
    return valor.replace('T', ' ').slice(0, 16);
}

/**
 * Ruta /remoto/auditoria : consulta de la traza del sistema (solo administrador).
 *
 *   GET /api/auditorias?page=&size=   -> X-Total-Count con el total real
 *
 * Cada escritura del backend deja una fila con el usuario del token. Es de solo
 * lectura: la app no crea ni borra auditoría.
 * Bloque 12: el backend entrega lo más reciente primero y la lista se pagina
 * con el total del servidor (antes se descargaban 200 y se recortaban en el móvil).
 */
export default function AuditoriaRemota() {
    const lista = useListaPaginada<AuditoriaDto>(
        (page, size) => auditoriasApi.listarPagina(page, size),
        { tamano: TAMANO },
    );

    return <FlatList
        contentContainerStyle={styles.contenido}
        data={lista.items}
        keyExtractor={item => String(item.id)}
        refreshing={lista.refrescando}
        onRefresh={() => void lista.recargar()}
        ListHeaderComponent={<View>
            <ReturnButton destinoSiNoHayHistorial="/remoto" />
            <Text style={styles.titulo}>Auditoría</Text>
            <Text style={styles.ayuda}>
                Traza de las escrituras del sistema con el usuario del token: quién
                creó, editó, borró, prestó o sancionó. Es solo lectura.
            </Text>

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
                vacio="Todavía no hay movimientos registrados. Crea o edita un registro y vuelve a esta pantalla."
            />

            {lista.items.length > 0 && <Text style={styles.seccion}>
                Movimientos recientes ({lista.total})
            </Text>}
        </View>}
        renderItem={({ item }) => <View style={styles.tarjeta}>
            <View style={styles.filaCabecera}>
                <Text style={styles.accion}>{item.accion}</Text>
                <Text style={styles.fecha}>{fechaCorta(item.fechaHora)}</Text>
            </View>
            <Text style={styles.dato}>
                {item.entidadAfectada}
                {item.idRegistro !== null ? ` #${item.idRegistro}` : ''}
            </Text>
            <Text style={styles.dato}>Usuario: {item.usuarioResponsable || '—'}</Text>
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
    recargar: { color: PALETTE.acento, fontWeight: '800' },
    seccion: { marginTop: 18, marginBottom: 6, fontWeight: '800', color: PALETTE.principal, fontSize: 16 },
    tarjeta: {
        backgroundColor: PALETTE.superficie,
        borderWidth: 1,
        borderColor: PALETTE.borde,
        borderRadius: 12,
        padding: 14,
        marginVertical: 6,
    },
    filaCabecera: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
    accion: { fontSize: 15, color: PALETTE.principal, fontWeight: '800', flex: 1 },
    fecha: { color: PALETTE.secundario, fontSize: 11, marginLeft: 8 },
    dato: { color: PALETTE.secundario, fontSize: 12, marginTop: 4 },
});
