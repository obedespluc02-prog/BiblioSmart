import { useState } from 'react';
import { ScrollView, StyleSheet, Text, TextInput } from 'react-native';
import { Boton } from './Boton';
import {
  validarEditorial,
  type EditorialFormErrores,
  type EditorialFormValue,
} from '../domain/validaciones';
import { PALETTE } from '../theme/palette';

type Props = {
  valorInicial?: EditorialFormValue;
  textoBoton: string;
  alGuardar: (valor: EditorialFormValue) => void;
};
const VACIO: EditorialFormValue = { nombre: '' };

/**
 * Formulario compartido para alta y edición.
 * Editorial solo tiene `nombre`: no se inventan campos que el dominio no tiene.
 */
export function EditorialForm({ valorInicial = VACIO, textoBoton, alGuardar }: Props) {
  const [valor, setValor] = useState<EditorialFormValue>(valorInicial);
  const [errores, setErrores] = useState<EditorialFormErrores>({});
  function guardar() {
    const encontrados = validarEditorial(valor);
    setErrores(encontrados);
    if (Object.keys(encontrados).length > 0) return;
    alGuardar({ nombre: valor.nombre.trim() });
  }
  return (
    <ScrollView contentContainerStyle={styles.contenido} keyboardShouldPersistTaps="handled">
      <Text style={styles.etiqueta}>NOMBRE DE LA EDITORIAL</Text>
      <TextInput
        accessibilityLabel="Nombre de la editorial"
        placeholder="Ej.: Editorial Planeta"
        value={valor.nombre}
        onChangeText={nombre => setValor({ nombre })}
        style={styles.entrada}
      />
      {errores.nombre && (
        <Text accessibilityRole="alert" style={styles.error}>{errores.nombre}</Text>
      )}
      <Boton titulo={textoBoton} onPress={guardar} estilo={styles.boton} />
      <Text style={styles.ayuda}>Validar en el móvil no reemplaza validar en Spring Boot.</Text>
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
