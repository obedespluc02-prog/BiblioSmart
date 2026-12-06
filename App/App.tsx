// App.tsx
import React, { useState } from 'react';
import { StatusBar } from 'expo-status-bar';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import { EditorialCard } from './src/components/EditorialCard';
import { EmptyState } from './src/components/EmptyState';
import { MetricCard } from './src/components/MetricCard';
import { TabSelector } from './src/components/TabSelector';
import { LibroCard } from './src/components/LibroCard';
import { EDITORIALES, LIBROS } from './src/data/demoData';
import type { Seccion } from './src/models/biblioteca';
import { PALETTE } from './src/theme/palette';

export default function App() {
  const [seccion, setSeccion] = useState<Seccion>('editoriales');
  const [editorialId, setEditorialId] = useState<number | null>(null);

  const editorialElegida = EDITORIALES.find((e) => e.id === editorialId) ?? null;

  const librosElegidos = editorialElegida
      ? LIBROS.filter((l) => l.id_editorial === editorialElegida.id)
      : [];

  return (
      <SafeAreaProvider>
        <SafeAreaView style={styles.pantalla} edges={['top', 'bottom']}>
          <StatusBar style="dark" />
          <ScrollView contentContainerStyle={styles.contenido}>
            <Text style={styles.sobreTitulo}>PROGRAMACIÓN APLICADA</Text>
            <Text style={styles.titulo}>BiblioSmart</Text>
            <Text style={styles.subtitulo}>
              Guía 02: componentes, props, estado y estilos.
            </Text>

            <View style={styles.indicadores}>
              <MetricCard label="Editoriales de ejemplo" value={EDITORIALES.length} />
              <MetricCard label="Libros de ejemplo" value={LIBROS.length} />
            </View>

            <Text style={styles.seccionTitulo}>Explorar información</Text>
            <TabSelector activeTab={seccion} onTabChange={setSeccion} />

            {seccion === 'editoriales' ? (
                <View style={styles.grupo}>
                  <Text style={styles.ayuda}>
                    Toca una editorial para ver su relación con los libros.
                  </Text>
                  {EDITORIALES.map((editorial) => (
                      <EditorialCard
                          key={editorial.id}
                          editorial={editorial}
                          cantidadLibros={
                            LIBROS.filter((l) => l.id_editorial === editorial.id).length
                          }
                          seleccionado={editorialId === editorial.id}
                          alSeleccionar={() => setEditorialId(editorial.id)}
                      />
                  ))}

                  {editorialElegida && (
                      <View style={styles.detallePanel}>
                        <Text style={styles.detalleTitulo}>
                          Libros de {editorialElegida.nombre}
                        </Text>
                        {librosElegidos.length === 0 ? (
                            <EmptyState mensaje="Esta editorial no tiene libros registrados en los datos de ejemplo." />
                        ) : (
                            librosElegidos.map((libro) => (
                                <LibroCard
                                    key={libro.id}
                                    libro={libro}
                                    nombreEditorial={editorialElegida.nombre}
                                />
                            ))
                        )}
                      </View>
                  )}
                </View>
            ) : (
                <View style={styles.grupo}>
                  <Text style={styles.ayuda}>
                    Esta lista muestra todos los libros de demostración.
                  </Text>
                  {LIBROS.map((libro) => {
                    const editorialPropietaria = EDITORIALES.find(
                        (e) => e.id === libro.id_editorial
                    );
                    return (
                        <LibroCard
                            key={libro.id}
                            libro={libro}
                            nombreEditorial={editorialPropietaria?.nombre ?? 'Editorial no encontrada'}
                        />
                    );
                  })}
                </View>
            )}

            <Text style={styles.aviso}>
              IMPORTANTE: son datos locales inventados; no hay API REST ni PostgreSQL.
            </Text>
            <Text style={styles.pie}>Editorial (1) → Libro (N)</Text>
          </ScrollView>
        </SafeAreaView>
      </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  pantalla: { flex: 1, backgroundColor: PALETTE.fondo },
  contenido: { paddingHorizontal: 18, paddingTop: 20, paddingBottom: 48 },
  sobreTitulo: { color: PALETTE.acento, fontSize: 12, fontWeight: '800' },
  titulo: { color: PALETTE.principal, fontSize: 32, fontWeight: '800', marginTop: 7 },
  subtitulo: { color: PALETTE.secundario, marginTop: 8, fontSize: 15 },
  indicadores: { flexDirection: 'row', gap: 12, marginTop: 22 },
  seccionTitulo: {
    marginTop: 26,
    fontSize: 19,
    fontWeight: '800',
    color: PALETTE.principal,
  },
  grupo: { marginTop: 16 },
  ayuda: { color: PALETTE.secundario, marginBottom: 13, lineHeight: 21 },
  detallePanel: {
    backgroundColor: PALETTE.fondo,
    paddingTop: 12,
    borderTopWidth: 1,
    borderColor: PALETTE.borde,
    marginTop: 10,
  },
  detalleTitulo: {
    color: PALETTE.principal,
    fontSize: 18,
    fontWeight: '800',
    marginBottom: 12,
  },
  aviso: { marginTop: 18, color: PALETTE.acento, lineHeight: 21, fontSize: 13 },
  pie: { marginTop: 23, textAlign: 'center', color: PALETTE.secundario },
});
