import { useState } from 'react';
import { ScrollView, StyleSheet, Text, TextInput } from 'react-native';
import { Boton } from './Boton';
import {
    validarAutor,
    type AutorFormErrores,
    type AutorFormValue,
} from '../domain/validaciones';
import { PALETTE } from '../theme/palette';

type Props = {
    valorInicial?: AutorFormValue;
    textoBoton: string;
    alGuardar: (valor: AutorFormValue) => void;
};

const VACIO: AutorFormValue = { nombre: '' };

/**
 * Formulario compartido para alta y edición de autores.
 * Autor solo tiene `nombre`: no se inventan campos que el dominio no tiene.
 * La validación del móvil es una ayuda; la decisión final es del backend.
 */
export function AutorForm({ valorInicial = VACIO, textoBoton, alGuardar }: Props) {
    const [valor, setValor] = useState<AutorFormValue>(valorInicial);
    const [errores, setErrores] = useState<AutorFormErrores>({});

    function guardar() {
        const encontrados = validarAutor(valor);
        setErrores(encontrados);
        if (Object.keys(encontrados).length > 0) return;
        alGuardar({ nombre: valor.nombre.trim() });
    }

    return (
        <ScrollView contentContainerStyle={styles.contenido} keyboardShouldPersistTaps="handled">
            <Text style={styles.etiqueta}>NOMBRE DEL AUTOR</Text>
            <TextInput
                accessibilityLabel="Nombre del autor"
                placeholder="Ej.: Gabriel García Márquez"
                value={valor.nombre}
                onChangeText={nombre => setValor({ nombre })}
                style={styles.entrada}
                autoCapitalize="words"
                maxLength={120}
            />
            {errores.nombre && (
                <Text accessibilityRole="alert" style={styles.error}>{errores.nombre}</Text>
            )}
            <Boton titulo={textoBoton} onPress={guardar} estilo={styles.boton} />
            <Text style={styles.ayuda}>
                Los nombres repetidos sí se permiten (el id distingue a cada autor).
                El backend solo rechaza borrar un autor que tenga libros asociados
                (409 con el motivo).
            </Text>
        </ScrollView>
    );
}

const styles = StyleSheet.create({
    contenido: { padding: 18, paddingBottom: 55 },
    etiqueta: { fontWeight: '800', color: PALETTE.principal, marginTop: 16, marginBottom: 8 },
    entrada: {
        backgroundColor: PALETTE.superficie,
        padding: 13,
        borderWidth: 1,
        borderColor: PALETTE.borde,
        borderRadius: 10,
        color: PALETTE.principal,
    },
    error: { color: PALETTE.error, marginTop: 5, fontSize: 13 },
    // El aspecto lo aporta <Boton>; aquí solo la separación superior.
    boton: { marginTop: 24 },
    ayuda: { marginTop: 15, color: PALETTE.secundario, lineHeight: 21 },
});
