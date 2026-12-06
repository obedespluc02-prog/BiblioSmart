import { describe, expect, it } from 'vitest';
import {
    candidatosSubred,
    direccionCorta,
    esDireccionLocal,
    ipv4Valida,
    normalizarUrlServidor,
    origenDeUrl,
    prefijoSubred,
} from '../src/utils/servidor';

/** Bloque 14: la dirección del backend se valida y se calcula sin tocar la red. */
describe('servidor', () => {
    it('reconoce solo IPv4 válidas', () => {
        expect(ipv4Valida('192.168.1.57')).toBe(true);
        expect(ipv4Valida('0.0.0.0')).toBe(true);
        expect(ipv4Valida('192.168.1.256')).toBe(false);
        expect(ipv4Valida('192.168.1')).toBe(false);
        expect(ipv4Valida('pc.local')).toBe(false);
        expect(ipv4Valida('')).toBe(false);
    });

    it('normaliza lo que escribe el usuario y siempre termina en /api', () => {
        expect(normalizarUrlServidor('192.168.1.12:8080')).toBe('http://192.168.1.12:8080/api');
        expect(normalizarUrlServidor('http://192.168.1.12:8080')).toBe('http://192.168.1.12:8080/api');
        expect(normalizarUrlServidor('http://192.168.1.12:8080/api/')).toBe('http://192.168.1.12:8080/api');
        expect(normalizarUrlServidor('  10.0.2.2:8080  ')).toBe('http://10.0.2.2:8080/api');
        expect(normalizarUrlServidor('https://biblioteca.miescuela.edu/api')).toBe(
            'https://biblioteca.miescuela.edu/api',
        );
        expect(normalizarUrlServidor('localhost:8080')).toBe('http://localhost:8080/api');
    });

    it('rechaza direcciones inválidas', () => {
        expect(normalizarUrlServidor('')).toBeNull();
        expect(normalizarUrlServidor('   ')).toBeNull();
        expect(normalizarUrlServidor('http://')).toBeNull();
        expect(normalizarUrlServidor('192.168.1.12:99999')).toBeNull();
        expect(normalizarUrlServidor('192.168.1.12:0')).toBeNull();
        expect(normalizarUrlServidor('ftp://192.168.1.12')).toBeNull();
    });

    it('calcula la subred /24 del teléfono', () => {
        expect(prefijoSubred('192.168.1.57')).toBe('192.168.1.');
        expect(prefijoSubred('10.0.0.4')).toBe('10.0.0.');
        expect(prefijoSubred('192.168.1')).toBeNull();
        expect(prefijoSubred('0.0.0.0')).toBe('0.0.0.');
    });

    it('enumera la subred sin incluir el propio teléfono', () => {
        const lista = candidatosSubred('192.168.1.57');
        expect(lista).toHaveLength(253);
        expect(lista[0]).toBe('http://192.168.1.1:8080/api');
        expect(lista).not.toContain('http://192.168.1.57:8080/api');
        expect(lista).toContain('http://192.168.1.254:8080/api');
    });

    it('respeta el puerto y las exclusiones', () => {
        const lista = candidatosSubred('192.168.1.57', 9090, ['192.168.1.1']);
        expect(lista[0]).toBe('http://192.168.1.2:9090/api');
        expect(lista).not.toContain('http://192.168.1.1:9090/api');
        expect(candidatosSubred('no-es-ip')).toEqual([]);
    });

    it('separa el origen que usa /actuator/health', () => {
        expect(origenDeUrl('http://192.168.1.12:8080/api')).toBe('http://192.168.1.12:8080');
        expect(origenDeUrl('http://192.168.1.12:8080/api/')).toBe('http://192.168.1.12:8080');
        expect(origenDeUrl('http://192.168.1.12:8080')).toBe('http://192.168.1.12:8080');
    });

    it('muestra la dirección sin esquema ni /api', () => {
        expect(direccionCorta('http://192.168.1.12:8080/api')).toBe('192.168.1.12:8080');
        expect(direccionCorta('https://biblioteca.miescuela.edu/api')).toBe('biblioteca.miescuela.edu');
    });

    it('distingue una IP privada (se escanea) de una URL pública (no se escanea)', () => {
        expect(esDireccionLocal('http://192.168.1.12:8080/api')).toBe(true);
        expect(esDireccionLocal('http://10.0.2.2:8080/api')).toBe(true);
        expect(esDireccionLocal('http://172.20.0.5:8080/api')).toBe(true);
        expect(esDireccionLocal('http://172.32.0.5:8080/api')).toBe(false);
        expect(esDireccionLocal('http://8.8.8.8:8080/api')).toBe(false);
        expect(esDireccionLocal('https://biblioteca.miescuela.edu/api')).toBe(false);
        expect(esDireccionLocal('http://localhost:8080/api')).toBe(false);
        expect(esDireccionLocal('no-es-url')).toBe(false);
    });
});
