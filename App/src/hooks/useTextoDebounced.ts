import { useEffect, useState } from 'react';

/**
 * Bloque 12: retrasa un texto para no pedir al servidor en cada tecla.
 *
 * El `setTimeout` se cancela al cambiar el valor, así solo la última pausa de
 * escritura dispara la petición. No se usa `useDeferredValue` porque aquí lo que
 * se ahorra es una petición de red, no un render.
 */
export function useTextoDebounced(valor: string, retrasoMs = 350): string {
    const [retrasado, setRetrasado] = useState(valor);

    useEffect(() => {
        const temporizador = setTimeout(() => setRetrasado(valor), retrasoMs);
        return () => clearTimeout(temporizador);
    }, [valor, retrasoMs]);

    return retrasado;
}
