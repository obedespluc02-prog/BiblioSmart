import { StyleSheet, Text, View } from 'react-native';
import { Boton } from './Boton';
import { hayMas, siguientes, textoProgreso } from '../utils/paginacion';
import { PALETTE } from '../theme/palette';

/**
 * Bloque 12: pie común de las listas paginadas.
 * Muestra el progreso real («Mostrando 50 de 120») y el botón para pedir la
 * siguiente página. Cuando ya está todo, solo deja el progreso.
 */
type Props = {
    cargados: number;
    total: number;
    tamano: number;
    cargandoMas: boolean;
    onCargarMas: () => void;
};

export function PieDeLista({ cargados, total, tamano, cargandoMas, onCargarMas }: Props) {
    if (total <= 0) return null;
    const quedan = hayMas(cargados, total);
    return <View style={styles.pie}>
        <Text style={styles.progreso}>{textoProgreso(cargados, total)}</Text>
        {quedan && <Boton
            titulo={`Cargar ${siguientes(cargados, total, tamano)} más`}
            variante="suave"
            cargando={cargandoMas}
            textoCargando="Cargando…"
            onPress={onCargarMas}
            estilo={styles.boton}
        />}
    </View>;
}

const styles = StyleSheet.create({
    pie: { marginTop: 14, alignItems: 'center' },
    progreso: { color: PALETTE.secundario, fontSize: 12 },
    // El aspecto lo aporta <Boton variante="suave">; aquí solo la separación.
    boton: { marginTop: 8, alignSelf: 'stretch' },
});
