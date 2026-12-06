import { useState } from 'react';
import { CameraView, useCameraPermissions } from 'expo-camera';
import { Modal, Pressable, StyleSheet, Text, View } from 'react-native';
import { PALETTE } from '../theme/palette';

/**
 * Bloque 13: lector de ISBN con la cámara.
 *
 * Solo acepta códigos de barras EAN-13 (el formato del ISBN moderno). El teclado
 * manual sigue disponible en el formulario como respaldo: si la cámara no está,
 * el permiso se niega o la etiqueta está dañada, se escribe el número a mano.
 *
 * `onBarcodeScanned` se dispara muchas veces por segundo, así que se guarda el
 * último código para no repetir el mismo ISBN en bucle.
 */
type Props = {
    visible: boolean;
    onCerrar: () => void;
    onEscanear: (isbn: string) => void;
};

export function EscanerIsbn({ visible, onCerrar, onEscanear }: Props) {
    const [permiso, pedirPermiso] = useCameraPermissions();
    // El componente se monta cada vez que se abre el escáner, así que este estado
    // arranca limpio: no hace falta reiniciarlo con un efecto.
    const [ultimo, setUltimo] = useState<string | null>(null);

    function manejarCodigo(data: string) {
        const limpio = data.replace(/\D/g, '');
        // Un ISBN-13 son 13 dígitos; se ignoran lecturas parciales o de otros formatos.
        if (limpio.length !== 13 || limpio === ultimo) return;
        setUltimo(limpio);
        onEscanear(limpio);
        onCerrar();
    }

    return <Modal visible={visible} animationType="slide" onRequestClose={onCerrar}>
        <View style={styles.contenedor}>
            <Text style={styles.titulo}>Escanear ISBN</Text>
            <Text style={styles.ayuda}>
                Apunta al código de barras EAN-13 de la contraportada. Si no lo lee,
                cierra esta ventana y escribe el número a mano.
            </Text>

            {!permiso
                ? <Text style={styles.ayuda}>Comprobando permiso de cámara…</Text>
                : !permiso.granted
                    ? <View style={styles.permisoCaja}>
                        <Text style={styles.permisoTexto}>
                            BiblioSmart necesita la cámara para leer el código de barras.
                        </Text>
                        <Pressable
                            accessibilityRole="button"
                            onPress={() => void pedirPermiso()}
                            style={styles.boton}
                        >
                            <Text style={styles.blanco}>
                                {permiso.canAskAgain ? 'Permitir cámara' : 'Abrir ajustes del sistema'}
                            </Text>
                        </Pressable>
                    </View>
                    : <View style={styles.camaraCaja}>
                        <CameraView
                            style={styles.camara}
                            facing="back"
                            barcodeScannerSettings={{ barcodeTypes: ['ean13'] }}
                            onBarcodeScanned={({ data }) => manejarCodigo(data)}
                        />
                        <View pointerEvents="none" style={styles.marco} />
                    </View>}

            <Pressable accessibilityRole="button" onPress={onCerrar} style={styles.cancelar}>
                <Text style={styles.cancelarTexto}>Cancelar</Text>
            </Pressable>
        </View>
    </Modal>;
}

const styles = StyleSheet.create({
    contenedor: { flex: 1, backgroundColor: PALETTE.principal, padding: 20, paddingTop: 40 },
    titulo: { color: PALETTE.superficie, fontSize: 22, fontWeight: '800' },
    ayuda: { color: PALETTE.borde, lineHeight: 20, marginTop: 10 },
    camaraCaja: {
        flex: 1,
        marginTop: 18,
        borderRadius: 16,
        overflow: 'hidden',
        justifyContent: 'center',
    },
    camara: { flex: 1 },
    marco: {
        position: 'absolute',
        alignSelf: 'center',
        width: '82%',
        height: 140,
        borderWidth: 3,
        borderColor: PALETTE.acentoClaro,
        borderRadius: 12,
    },
    permisoCaja: { marginTop: 24 },
    permisoTexto: { color: PALETTE.superficie, lineHeight: 21 },
    boton: {
        backgroundColor: PALETTE.acento,
        borderRadius: 12,
        padding: 15,
        marginTop: 16,
    },
    blanco: { color: PALETTE.superficie, fontWeight: '800', textAlign: 'center' },
    cancelar: { marginTop: 16, padding: 15, borderRadius: 12, backgroundColor: PALETTE.superficie },
    cancelarTexto: { color: PALETTE.principal, fontWeight: '800', textAlign: 'center' },
});
