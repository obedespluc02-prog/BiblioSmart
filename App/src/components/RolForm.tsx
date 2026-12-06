import { useState } from 'react';
import { ScrollView, StyleSheet, Text, TextInput } from 'react-native';
import { validarRol, type RolFormErrores, type RolFormValue } from '../domain/validaciones';
import { Boton } from './Boton';
import { PALETTE } from '../theme/palette';

type Props = {
    valorInicial?: RolFormValue;
    textoBoton: string;
    alGuardar: (valor: RolFormValue) => void;
};

const VACIO: RolFormValue = { nombreRol: '', descripcion: '' };

/**
 * Formulario del rol (solo ADMINISTRADOR).
 *
 * El nombre es lo que viaja en el JWT como ROLE_<NOMBRE>, así que se escribe en
 * mayúsculas por comodidad; el backend lo guarda tal cual. Eliminar un rol con
 * usuarios asignados devuelve 409 y la pantalla muestra el motivo.
 */
export function RolForm({ valorInicial = VACIO, textoBoton, alGuardar }: Props) {
    const [valor, setValor] = useState<RolFormValue>(valorInicial);
    const [errores, setErrores] = useState<RolFormErrores>({});

    function cambiar(campo: keyof RolFormValue, texto: string) {
        setValor(actual => ({ ...actual, [campo]: texto }));
        if (errores[campo]) setErrores(actual => ({ ...actual, [campo]: undefined }));
    }

    function guardar() {
        const limpio: RolFormValue = {
            nombreRol: valor.nombreRol.trim(),
            descripcion: valor.descripcion.trim(),
        };
        const encontrados = validarRol(limpio);
        setErrores(encontrados);
        if (Object.keys(encontrados).length > 0) return;
        alGuardar(limpio);
    }

    return <ScrollView contentContainerStyle={styles.contenido} keyboardShouldPersistTaps="handled">
        <Text style={styles.etiqueta}>NOMBRE DEL ROL</Text>
        <TextInput
            accessibilityLabel="Nombre del rol"
            placeholder="Ej.: AUXILIAR"
            value={valor.nombreRol}
            onChangeText={texto => cambiar('nombreRol', texto.toUpperCase())}
            autoCapitalize="characters"
            autoCorrect={false}
            maxLength={100}
            style={styles.entrada}
        />
        {errores.nombreRol && (
            <Text accessibilityRole="alert" style={styles.errorCampo}>{errores.nombreRol}</Text>
        )}

        <Text style={styles.etiqueta}>DESCRIPCIÓN (OPCIONAL)</Text>
        <TextInput
            accessibilityLabel="Descripción del rol"
            placeholder="Qué puede hacer este rol"
            value={valor.descripcion}
            onChangeText={texto => cambiar('descripcion', texto)}
            multiline
            numberOfLines={4}
            maxLength={500}
            style={[styles.entrada, styles.area]}
        />
        {errores.descripcion && (
            <Text accessibilityRole="alert" style={styles.errorCampo}>{errores.descripcion}</Text>
        )}

        <Boton titulo={textoBoton} onPress={guardar} estilo={styles.boton} />

        <Text style={styles.ayuda}>
            El nombre del rol viaja en el JWT como ROLE_&lt;NOMBRE&gt;. Si cambias el
            nombre de un rol con usuarios, esos usuarios conservan el id del rol pero
            el token nuevo usará el nombre nuevo. Un rol con usuarios asignados no se
            puede eliminar: el backend responde 409.
        </Text>
    </ScrollView>;
}

const styles = StyleSheet.create({
    contenido: { padding: 18, paddingBottom: 55 },
    etiqueta: { fontWeight: '800', color: PALETTE.principal, marginTop: 18, marginBottom: 8 },
    entrada: {
        backgroundColor: PALETTE.superficie,
        padding: 13,
        borderWidth: 1,
        borderColor: PALETTE.borde,
        borderRadius: 10,
        color: PALETTE.principal,
    },
    area: { minHeight: 100, textAlignVertical: 'top' },
    errorCampo: { color: PALETTE.error, marginTop: 5, fontSize: 13 },
    // El aspecto lo aporta <Boton>; aquí solo la separación superior.
    boton: { marginTop: 26 },
    ayuda: { marginTop: 16, color: PALETTE.secundario, lineHeight: 21 },
});
