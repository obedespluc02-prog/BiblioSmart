import { describe, expect, it } from 'vitest';
import { filtrarLibros, normalizarBusqueda } from '../src/utils/busqueda';

const LIBROS = [
    {
        id: '1',
        titulo: 'Cien años de soledad',
        categoria: 'Novela',
        isbn: 9788437604947,
        autores: ['Gabriel García Márquez'],
        editorial: 'Sudamericana',
    },
    {
        id: '2',
        titulo: 'El amor en los tiempos del cólera',
        categoria: 'Romance',
        isbn: 9780307350446,
        autores: ['Gabriel García Márquez'],
        editorial: 'Oveja Negra',
    },
    {
        id: '3',
        titulo: 'Introducción a los algoritmos',
        categoria: 'Tecnología',
        isbn: 9780262046305,
        autores: ['Thomas H. Cormen'],
        editorial: 'MIT Press',
    },
];

describe('Normalización de la búsqueda', () => {
    it('pasa a minúsculas y quita tildes', () => {
        expect(normalizarBusqueda('  GARCÍA  ')).toBe('garcia');
        expect(normalizarBusqueda('Cólera')).toBe('colera');
    });
});

describe('Búsqueda de libros', () => {
    it('sin consulta devuelve todos los libros', () => {
        expect(filtrarLibros(LIBROS, '')).toHaveLength(3);
        expect(filtrarLibros(LIBROS, '   ')).toHaveLength(3);
    });

    it('encuentra por título sin distinguir mayúsculas ni tildes', () => {
        expect(filtrarLibros(LIBROS, 'ANOS').map(l => l.id)).toEqual(['1']);
        expect(filtrarLibros(LIBROS, 'colera').map(l => l.id)).toEqual(['2']);
    });

    it('encuentra por autor', () => {
        expect(filtrarLibros(LIBROS, 'garcia marquez').map(l => l.id)).toEqual(['1', '2']);
    });

    it('encuentra por categoría', () => {
        expect(filtrarLibros(LIBROS, 'tecnologia').map(l => l.id)).toEqual(['3']);
    });

    it('encuentra por editorial', () => {
        expect(filtrarLibros(LIBROS, 'oveja').map(l => l.id)).toEqual(['2']);
    });

    it('encuentra por ISBN', () => {
        expect(filtrarLibros(LIBROS, '9780262046305').map(l => l.id)).toEqual(['3']);
    });

    it('exige que aparezcan todos los términos', () => {
        expect(filtrarLibros(LIBROS, 'garcia novela').map(l => l.id)).toEqual(['1']);
        expect(filtrarLibros(LIBROS, 'garcia tecnologia')).toEqual([]);
    });

    it('devuelve vacío cuando no hay coincidencias', () => {
        expect(filtrarLibros(LIBROS, 'no existe')).toEqual([]);
    });
});
