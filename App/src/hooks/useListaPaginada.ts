import { useCallback, useEffect, useRef, useState } from 'react';
import { useFocusEffect } from 'expo-router';
import type { Pagina } from '../infra/http/apiClient';
import { mensajeDeError } from '../utils/errores';

/**
 * Bloque 12: lista paginada contra el servidor.
 *
 * El adaptador REST entrega una `Pagina<T>` (datos + total). Este hook maneja:
 *   - carga inicial, pull-to-refresh y «cargar más»;
 *   - recarga automática al volver a la pantalla (useFocusEffect);
 *   - reinicio cuando cambia la búsqueda (`clave`);
 *   - estados de cargando, refrescando, cargando más y error.
 *
 * El cargador se guarda en una ref para que la pantalla pueda recrearlo en cada
 * render sin provocar bucles de peticiones.
 */
export type CargadorPagina<T> = (page: number, size: number) => Promise<Pagina<T>>;

type Opciones = {
    /** Registros por página (el backend admite de 1 a 200). */
    tamano?: number;
    /** Si cambia (por ejemplo, el texto buscado), la lista vuelve a la página 0. */
    clave?: string;
    /** Recargar al volver a la pantalla. Por defecto, sí. */
    alEnfocar?: boolean;
};

type Modo = 'inicial' | 'refresco' | 'mas';

export function useListaPaginada<T>(cargador: CargadorPagina<T>, opciones: Opciones = {}) {
    const { tamano = 50, clave = '', alEnfocar = true } = opciones;

    const [items, setItems] = useState<T[]>([]);
    const [total, setTotal] = useState(0);
    const [pagina, setPagina] = useState(0);
    const [cargando, setCargando] = useState(true);
    const [refrescando, setRefrescando] = useState(false);
    const [cargandoMas, setCargandoMas] = useState(false);
    const [error, setError] = useState('');

    const cargadorRef = useRef(cargador);
    const peticionRef = useRef(0);
    const hayDatosRef = useRef(false);

    useEffect(() => { cargadorRef.current = cargador; }, [cargador]);
    useEffect(() => { hayDatosRef.current = items.length > 0; }, [items.length]);

    const pedir = useCallback(async (page: number, modo: Modo) => {
        const id = ++peticionRef.current;
        if (modo === 'inicial') setCargando(true);
        if (modo === 'refresco') setRefrescando(true);
        if (modo === 'mas') setCargandoMas(true);
        setError('');
        try {
            const respuesta = await cargadorRef.current(page, tamano);
            if (id !== peticionRef.current) return; // respuesta vieja: se descarta
            setItems(actual => (page === 0 ? respuesta.datos : [...actual, ...respuesta.datos]));
            setTotal(respuesta.total);
            setPagina(page);
        } catch (e) {
            if (id !== peticionRef.current) return;
            setError(mensajeDeError(e));
        } finally {
            if (id === peticionRef.current) {
                setCargando(false);
                setRefrescando(false);
                setCargandoMas(false);
            }
        }
    }, [tamano]);

    /** Pull-to-refresh y botón «Reintentar». */
    const recargar = useCallback(
        () => pedir(0, hayDatosRef.current ? 'refresco' : 'inicial'),
        [pedir],
    );

    /** Pide la página siguiente y la añade a la lista. */
    const cargarMas = useCallback(() => {
        if (cargando || cargandoMas || items.length >= total) return Promise.resolve();
        return pedir(pagina + 1, 'mas');
    }, [pedir, pagina, total, items.length, cargando, cargandoMas]);

    // La búsqueda se resuelve en el servidor: al cambiar, se empieza de cero.
    const primeraClave = useRef(true);
    useEffect(() => {
        if (primeraClave.current) {
            primeraClave.current = false;
            return;
        }
        setItems([]);
        setTotal(0);
        void pedir(0, 'inicial');
    }, [clave, pedir]);

    // Al volver a la pantalla (tras crear/editar/eliminar) se refresca sola.
    useFocusEffect(useCallback(() => {
        if (!alEnfocar) return;
        void pedir(0, hayDatosRef.current ? 'refresco' : 'inicial');
    }, [alEnfocar, pedir]));

    return {
        items,
        total,
        pagina,
        cargando,
        refrescando,
        cargandoMas,
        error,
        recargar,
        cargarMas,
        hayMas: items.length < total,
    };
}
