import {
    Pressable,
    StyleSheet,
    Text,
    type PressableProps,
    type StyleProp,
    type TextStyle,
    type ViewStyle,
} from 'react-native';
import { PALETTE } from '../theme/palette';
import { ALTURA_TOQUE, RADIO, SOMBRA_SUAVE, TIPOGRAFIA } from '../theme/tokens';

/**
 * Botón único de la app.
 *
 * Antes cada pantalla repetía `accion / accionTexto / accionBlanco` con sus
 * propios radios y alturas. Aquí se centraliza:
 *   - variantes (primario, oscuro, secundario, suave, peligro),
 *   - altura táctil mínima de 48 px,
 *   - subtítulo opcional (los menús lo usan),
 *   - estado pulsado, deshabilitado y de carga.
 *
 * Acepta props de Pressable (onPress, accessibilityRole, testID…) para poder
 * seguir usándolo dentro de <Link asChild> si hiciera falta.
 */
export type VarianteBoton =
    | 'primario'
    | 'oscuro'
    | 'secundario'
    | 'suave'
    | 'peligro'
    | 'peligroSuave';

type EstiloVariante = {
    caja: ViewStyle;
    titulo: TextStyle;
    subtitulo: TextStyle;
};

const PALETA_VARIANTE: Record<VarianteBoton, EstiloVariante> = {
    primario: {
        caja: { backgroundColor: PALETTE.acento },
        titulo: { color: PALETTE.superficie },
        subtitulo: { color: PALETTE.acentoClaro },
    },
    oscuro: {
        caja: { backgroundColor: PALETTE.principal, ...SOMBRA_SUAVE },
        titulo: { color: PALETTE.superficie },
        subtitulo: { color: PALETTE.acentoClaro },
    },
    secundario: {
        caja: {
            backgroundColor: PALETTE.superficie,
            borderWidth: 1,
            borderColor: PALETTE.borde,
            ...SOMBRA_SUAVE,
        },
        titulo: { color: PALETTE.principal },
        subtitulo: { color: PALETTE.secundario },
    },
    suave: {
        caja: { backgroundColor: PALETTE.acentoClaro },
        titulo: { color: PALETTE.principal },
        subtitulo: { color: PALETTE.secundario },
    },
    peligro: {
        caja: { backgroundColor: PALETTE.error },
        titulo: { color: PALETTE.superficie },
        subtitulo: { color: PALETTE.superficie },
    },
    // Acción destructiva pero secundaria (p. ej. quitar la portada): no grita tanto como el rojo sólido.
    peligroSuave: {
        caja: {
            backgroundColor: PALETTE.superficie,
            borderWidth: 1,
            borderColor: PALETTE.error,
        },
        titulo: { color: PALETTE.error },
        subtitulo: { color: PALETTE.error },
    },
};

type Props = Omit<PressableProps, 'style' | 'children'> & {
    titulo: string;
    subtitulo?: string;
    variante?: VarianteBoton;
    cargando?: boolean;
    /** Texto que sustituye al título mientras `cargando` es true. */
    textoCargando?: string;
    /**
     * Botón en línea (dentro de una tarjeta o junto a un mensaje de error):
     * se ajusta a su texto en vez de ocupar todo el ancho y baja la altura.
     * Sin esto, el botón es de ancho completo con altura táctil de 48 px.
     */
    compacto?: boolean;
    estilo?: StyleProp<ViewStyle>;
};

export function Boton({
    titulo,
    subtitulo,
    variante = 'primario',
    cargando = false,
    textoCargando,
    compacto = false,
    disabled,
    estilo,
    accessibilityRole = 'button',
    ...resto
}: Props) {
    const bloqueado = Boolean(disabled) || cargando;
    const colores = PALETA_VARIANTE[variante];
    // Con subtítulo el texto va a la izquierda; sin él, centrado como un botón.
    const alineadoIzquierda = Boolean(subtitulo);

    return (
        <Pressable
            {...resto}
            accessibilityRole={accessibilityRole}
            accessibilityState={{ disabled: bloqueado }}
            disabled={bloqueado}
            hitSlop={6}
            style={({ pressed }) => [
                estilos.caja,
                colores.caja,
                compacto && estilos.cajaCompacta,
                estilo,
                pressed && !bloqueado && estilos.pulsado,
                bloqueado && estilos.bloqueado,
            ]}
        >
            <Text
                style={[
                    estilos.titulo,
                    compacto && estilos.tituloCompacto,
                    colores.titulo,
                    !alineadoIzquierda && estilos.centrado,
                ]}
            >
                {cargando ? (textoCargando ?? 'Espera…') : titulo}
            </Text>
            {!!subtitulo && !cargando && (
                <Text
                    style={[
                        estilos.subtitulo,
                        colores.subtitulo,
                        !alineadoIzquierda && estilos.centrado,
                    ]}
                >
                    {subtitulo}
                </Text>
            )}
        </Pressable>
    );
}

const estilos = StyleSheet.create({
    caja: {
        minHeight: ALTURA_TOQUE,
        justifyContent: 'center',
        paddingHorizontal: 16,
        paddingVertical: 14,
        borderRadius: RADIO.medio,
    },
    // En línea: no estira, se pega a la izquierda y respira menos.
    cajaCompacta: {
        minHeight: 0,
        alignSelf: 'flex-start',
        paddingHorizontal: 14,
        paddingVertical: 10,
    },
    titulo: { fontSize: TIPOGRAFIA.boton, fontWeight: '800' },
    tituloCompacto: { fontSize: TIPOGRAFIA.botonCompacto },
    subtitulo: { fontSize: TIPOGRAFIA.botonSubtitulo, marginTop: 4, lineHeight: 17 },
    centrado: { textAlign: 'center' },
    // Feedback táctil: sin sombras ni animaciones costosas.
    pulsado: { opacity: 0.88, transform: [{ scale: 0.995 }] },
    bloqueado: { opacity: 0.55 },
});
