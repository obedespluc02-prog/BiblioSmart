import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';
import { Boton } from './Boton';
import { PALETTE } from '../theme/palette';

/**
 * Bloque 12: estados de lista unificados.
 * Todas las pantallas muestran igual el error (con Reintentar) y la carga.
 * El estado vacío lo pinta la lista, para que se pueda desplazar con el resto.
 */
type Props = {
    cargando: boolean;
    error: string;
    /** Texto cuando no hay registros (se ignora si hay datos o error). */
    vacio?: string;
    hayDatos: boolean;
    onReintentar?: () => void;
};

export function EstadoLista({ cargando, error, vacio, hayDatos, onReintentar }: Props) {
    if (error) {
        return <View style={styles.cajaError}>
            <Text accessibilityRole="alert" style={styles.error}>{error}</Text>
            {onReintentar && <Boton
                titulo="Reintentar"
                variante="suave"
                compacto
                onPress={onReintentar}
                estilo={styles.reintentar}
            />}
        </View>;
    }
    if (cargando && !hayDatos) {
        return <ActivityIndicator color={PALETTE.acento} style={styles.cargando} />;
    }
    if (!cargando && !hayDatos && vacio) {
        return <Text style={styles.vacio}>{vacio}</Text>;
    }
    return null;
}

const styles = StyleSheet.create({
    cajaError: {
        backgroundColor: PALETTE.superficie,
        borderWidth: 1,
        borderColor: PALETTE.error,
        borderRadius: 12,
        padding: 14,
        marginVertical: 10,
    },
    error: { color: PALETTE.error, lineHeight: 20 },
    // <Boton compacto> pone el aspecto; aquí solo la separación.
    reintentar: { marginTop: 10 },
    cargando: { marginVertical: 14 },
    vacio: { color: PALETTE.secundario, marginTop: 12, lineHeight: 20 },
});
