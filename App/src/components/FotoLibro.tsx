import { useState } from 'react';
import { Image } from 'expo-image';
import { StyleSheet, Text, View } from 'react-native';
import { cabeceraAutorizacion } from '../infra/http/apiClient';
import { urlApiActual } from '../infra/http/servidor';
import { PALETTE } from '../theme/palette';

/**
 * Bloque 13: miniatura de la portada de un libro.
 *
 * La imagen se descarga de GET /api/libros/{id}/foto con el Bearer del token
 * (por eso no basta un <Image source={{ uri }}> normal). `expo-image` la cachea
 * en memoria y en disco, así al volver a la lista no se descarga otra vez.
 * Si el libro no tiene foto, se muestra la inicial del título como respaldo.
 */
type Props = {
    idLibro: string;
    titulo: string;
    foto: string | null;
    /** Alto en píxeles; el ancho se calcula con proporción de portada. */
    alto?: number;
};

export function FotoLibro({ idLibro, titulo, foto, alto = 64 }: Props) {
    // Se guarda QUÉ foto falló, no un simple booleano: si el libro cambia de
    // portada, `fallo` vuelve a false sin necesidad de un efecto.
    const [fotoFallida, setFotoFallida] = useState<string | null>(null);
    const ancho = Math.max(40, Math.round(alto * 0.72));
    const fallo = foto !== null && fotoFallida === foto;

    if (!foto || fallo) {
        return <View
            style={[styles.marco, { width: ancho, height: alto }]}
            accessibilityLabel={`Sin portada de ${titulo}`}
        >
            <Text style={styles.inicial}>
                {titulo.trim().charAt(0).toUpperCase() || '?'}
            </Text>
        </View>;
    }

    return <Image
        source={{
            uri: `${urlApiActual()}/libros/${idLibro}/foto`,
            headers: cabeceraAutorizacion(),
        }}
        style={[styles.imagen, { width: ancho, height: alto }]}
        contentFit="cover"
        cachePolicy="memory-disk"
        transition={150}
        onError={() => setFotoFallida(foto)}
        accessibilityLabel={`Portada de ${titulo}`}
    />;
}

const styles = StyleSheet.create({
    marco: {
        borderRadius: 8,
        backgroundColor: PALETTE.acentoClaro,
        borderWidth: 1,
        borderColor: PALETTE.borde,
        alignItems: 'center',
        justifyContent: 'center',
    },
    inicial: { color: PALETTE.acento, fontWeight: '800', fontSize: 22 },
    imagen: { borderRadius: 8, backgroundColor: PALETTE.acentoClaro },
});
