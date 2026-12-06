import { Fragment, useState, type ReactNode } from 'react';
import { Pressable, StyleSheet, Text } from 'react-native';
import { Boton } from './Boton';
import { PALETTE } from '../theme/palette';
import { siguienteVisible, textoVerMas } from '../utils/historial';

/**
 * Bloque 15: historial acotado.
 *
 * Los movimientos cerrados (reservas canceladas, préstamos devueltos,
 * sanciones cumplidas) se acumulan con el tiempo. La pantalla muestra primero lo
 * que está en curso y deja el historial cerrado tras un botón; al abrirlo se
 * pintan 5 registros y cada pulsación destapa otros 5.
 */
type PropsHistorial<T> = {
    elementos: T[];
    clave: (item: T) => string | number;
    render: (item: T) => ReactNode;
    textoVacio: string;
    porPagina?: number;
};

export function HistorialPlegable<T>({
    elementos,
    clave,
    render,
    textoVacio,
    porPagina = 5,
}: PropsHistorial<T>) {
    const [visibles, setVisibles] = useState(porPagina);

    if (elementos.length === 0) {
        return <Text style={styles.vacio}>{textoVacio}</Text>;
    }

    const mostrados = elementos.slice(0, visibles);
    const texto = textoVerMas(visibles, elementos.length, porPagina);

    return <>
        {mostrados.map(item => <Fragment key={clave(item)}>{render(item)}</Fragment>)}
        {texto !== null && <Boton
            titulo={texto}
            variante="suave"
            onPress={() => setVisibles(actual => siguienteVisible(actual, elementos.length, porPagina))}
            estilo={styles.boton}
        />}
    </>;
}

type PropsSeccion<T> = PropsHistorial<T> & {
    titulo: string;
};

/** Sección de historial cerrada por defecto: solo se abre si el lector la pide. */
export function SeccionHistorial<T>({
    titulo,
    elementos,
    clave,
    render,
    textoVacio,
    porPagina = 5,
}: PropsSeccion<T>) {
    const [abierto, setAbierto] = useState(false);

    if (elementos.length === 0) return null;

    return <>
        <Pressable
            accessibilityRole="button"
            onPress={() => setAbierto(actual => !actual)}
            style={styles.cabecera}
        >
            <Text style={styles.cabeceraTitulo}>{titulo} ({elementos.length})</Text>
            <Text style={styles.cabeceraAccion}>{abierto ? 'Ocultar' : 'Ver'}</Text>
        </Pressable>
        {abierto && <HistorialPlegable
            elementos={elementos}
            clave={clave}
            render={render}
            textoVacio={textoVacio}
            porPagina={porPagina}
        />}
    </>;
}

const styles = StyleSheet.create({
    vacio: { color: PALETTE.secundario },
    // El aspecto lo aporta <Boton variante="suave">; aquí solo la separación.
    boton: { marginTop: 8, alignSelf: 'stretch' },
    cabecera: {
        marginTop: 10,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        backgroundColor: PALETTE.superficie,
        borderWidth: 1,
        borderColor: PALETTE.borde,
        borderRadius: 10,
        paddingVertical: 11,
        paddingHorizontal: 13,
    },
    cabeceraTitulo: { color: PALETTE.secundario, fontWeight: '700', flexShrink: 1 },
    cabeceraAccion: { color: PALETTE.acento, fontWeight: '800', marginLeft: 12 },
});
