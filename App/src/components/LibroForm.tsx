import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import type { Editorial } from '../models/biblioteca';
import { normalizarIsbn, validarLibro, type LibroFormValue, type LibroFormErrores } from '../domain/validaciones';
import { EscanerIsbn } from './EscanerIsbn';
import { Boton } from './Boton';
import { PALETTE } from '../theme/palette';

type AutorOpcion = { id: number; nombre: string };

type Props = {
  editoriales: readonly Editorial[];
  /** Autores del catálogo. Si no llega, la sección de autores no se muestra. */
  autores?: readonly AutorOpcion[];
  /** IDs de los autores que el libro ya tiene (edición). */
  autoresIniciales?: readonly number[];
  valorInicial?: LibroFormValue;
  textoBoton?: string;
  alGuardar: (valor: LibroFormValue, idsAutores: number[]) => void;
};
const VACIO: LibroFormValue = { id_editorial: null, titulo: '', categoria: '', isbn: '', anioPublicacion: '' };

/** Formulario CONTROLADO; el padre decide si solo muestra o si persiste. */
export function LibroForm({
  editoriales,
  autores,
  autoresIniciales = [],
  valorInicial = VACIO,
  textoBoton = 'Revisar datos',
  alGuardar,
}: Props) {
  const [form, setForm] = useState<LibroFormValue>(valorInicial);
  const [idsAutores, setIdsAutores] = useState<number[]>([...autoresIniciales]);
  const [errores, setErrores] = useState<LibroFormErrores>({});
  const [intentado, setIntentado] = useState(false);
  const [escanerAbierto, setEscanerAbierto] = useState(false);
  function cambiar<K extends keyof LibroFormValue>(clave: K, valor: LibroFormValue[K]) {
    setForm(actual => ({ ...actual, [clave]: valor }));
    if (intentado) setErrores({});
  }
  function alternarAutor(id: number) {
    setIdsAutores(actual => actual.includes(id)
      ? actual.filter(otro => otro !== id)
      : [...actual, id]);
  }
  function guardar() {
    setIntentado(true);
    const encontrados = validarLibro(form, editoriales.map(e => e.id));
    setErrores(encontrados);
    if (Object.keys(encontrados).length !== 0) return;
    alGuardar({ ...form, isbn: normalizarIsbn(form.isbn), titulo: form.titulo.trim(),
      categoria: form.categoria.trim(), anioPublicacion: form.anioPublicacion.trim() }, idsAutores);
  }
  return (
    <ScrollView contentContainerStyle={styles.contenido} keyboardShouldPersistTaps="handled">
      <Text style={styles.etiqueta}>EDITORIAL PROPIETARIA (OBLIGATORIO)</Text>
      {editoriales.map(editorial => (
        <Pressable key={editorial.id} accessibilityRole="radio" accessibilityState={{ selected: form.id_editorial === editorial.id }}
          onPress={() => cambiar('id_editorial', editorial.id)} style={[styles.opcion, form.id_editorial === editorial.id && styles.seleccionado]}>
          <Text style={styles.texto}>{form.id_editorial === editorial.id ? '● ' : '○ '}{editorial.nombre}</Text>
        </Pressable>
      ))}
      {errores.id_editorial && <Text accessibilityRole="alert" style={styles.error}>{errores.id_editorial}</Text>}
      <Text style={styles.etiqueta}>TÍTULO</Text>
      <TextInput accessibilityLabel="Título" placeholder="Cien años de soledad" value={form.titulo}
        onChangeText={v => cambiar('titulo', v)} style={styles.entrada} />
      {errores.titulo && <Text accessibilityRole="alert" style={styles.error}>{errores.titulo}</Text>}
      <Text style={styles.etiqueta}>CATEGORÍA</Text>
      <TextInput accessibilityLabel="Categoría" placeholder="Novela" value={form.categoria}
        onChangeText={v => cambiar('categoria', v)} style={styles.entrada} />
      {errores.categoria && <Text accessibilityRole="alert" style={styles.error}>{errores.categoria}</Text>}
      <Text style={styles.etiqueta}>AÑO DE PUBLICACIÓN</Text>
      <TextInput accessibilityLabel="Año de publicación" placeholder="1967" keyboardType="number-pad"
        value={form.anioPublicacion} onChangeText={v => cambiar('anioPublicacion', v)} maxLength={4}
        style={styles.entrada} />
      {errores.anioPublicacion && <Text accessibilityRole="alert" style={styles.error}>{errores.anioPublicacion}</Text>}
      <Text style={styles.etiqueta}>ISBN (SOLO NÚMEROS)</Text>
      <TextInput accessibilityLabel="ISBN" placeholder="9788437604947" keyboardType="number-pad"
        value={form.isbn} onChangeText={v => cambiar('isbn', v)} maxLength={17}
        style={styles.entrada} />
      <Pressable accessibilityRole="button" onPress={() => setEscanerAbierto(true)} style={styles.escanear}>
        <Text style={styles.escanearTexto}>📷 Escanear código de barras (EAN-13)</Text>
      </Pressable>
      {errores.isbn && <Text accessibilityRole="alert" style={styles.error}>{errores.isbn}</Text>}
      {escanerAbierto && <EscanerIsbn
        visible
        onCerrar={() => setEscanerAbierto(false)}
        onEscanear={isbn => cambiar('isbn', isbn)}
      />}
      {autores !== undefined && <>
        <Text style={styles.etiqueta}>AUTORES (OPCIONAL)</Text>
        {autores.length === 0
          ? <Text style={styles.ayuda}>No hay autores en el catálogo. Créalos en «Autores» y vuelve a esta pantalla.</Text>
          : autores.map(autor => {
            const marcado = idsAutores.includes(autor.id);
            return <Pressable key={autor.id} accessibilityRole="checkbox" accessibilityState={{ checked: marcado }}
              onPress={() => alternarAutor(autor.id)} style={[styles.opcion, marcado && styles.seleccionado]}>
              <Text style={styles.texto}>{marcado ? '☑ ' : '☐ '}{autor.nombre}</Text>
            </Pressable>;
          })}
        {autores.length > 0 && <View style={styles.resumen}>
          <Text style={styles.resumenTexto}>
            {idsAutores.length === 0
              ? 'Sin autores seleccionados.'
              : `Seleccionados: ${idsAutores.length}`}
          </Text>
        </View>}
      </>}
      <Boton titulo={textoBoton} onPress={guardar} estilo={styles.boton} />
      <Text style={styles.ayuda}>Validar en el móvil no reemplaza validar en Spring Boot.</Text>
    </ScrollView>
  );
}
const styles = StyleSheet.create({
  contenido: { padding: 18, paddingBottom: 55 },
  etiqueta: { fontWeight: '800', color: PALETTE.principal, marginTop: 16, marginBottom: 8 },
  opcion: { padding: 12, borderRadius: 10, borderWidth: 1, borderColor: PALETTE.borde, marginBottom: 7 },
  seleccionado: { backgroundColor: PALETTE.acentoClaro, borderColor: PALETTE.acento },
  texto: { color: PALETTE.principal },
  resumen: { marginTop: 4, marginBottom: 2 },
  resumenTexto: { color: PALETTE.secundario, fontSize: 12 },
  entrada: { backgroundColor: PALETTE.superficie, padding: 13, borderWidth: 1, borderColor: PALETTE.borde, borderRadius: 10, color: PALETTE.principal },
  escanear: { marginTop: 8, padding: 11, borderRadius: 10, backgroundColor: PALETTE.acentoClaro, borderWidth: 1, borderColor: PALETTE.acento },
  escanearTexto: { textAlign: 'center', color: PALETTE.principal, fontWeight: '800', fontSize: 13 },
  error: { color: PALETTE.error, marginTop: 5, fontSize: 13 },
  // El aspecto lo aporta <Boton>; aquí solo la separación superior.
  boton: { marginTop: 24 },
  ayuda: { marginTop: 15, color: PALETTE.secundario, lineHeight: 21 },
});
