import { describe, expect, it } from 'vitest';
import {
    esFechaISOValida,
    normalizarIsbn,
    validarAutor,
    validarEditorial,
    validarEjemplar,
    validarLector,
    validarLibro,
    validarRol,
    validarSancion,
    validarUsuario,
} from '../src/domain/validaciones';

/**
 * Guía 14: pruebas unitarias de las reglas puras.
 * No importan React Native, expo-router ni HTTP: corren con Node.
 */

const EDITORIALES_VALIDAS = [1, 2, 3, 4];

const libroValido = {
    id_editorial: 1,
    titulo: 'Cien años de soledad',
    categoria: 'Novela',
    isbn: '9788437604947',
    anioPublicacion: '1967',
};

describe('Reglas del dominio: libro', () => {
    it('quita espacios y guiones del ISBN', () => {
        expect(normalizarIsbn(' 978-84-376-0494-7 ')).toBe('9788437604947');
    });

    it('rechaza un ISBN que no tiene 13 dígitos', () => {
        const errores = validarLibro(
            { ...libroValido, isbn: '978843760494' },
            EDITORIALES_VALIDAS,
        );
        expect(errores.isbn).toBeTruthy();
    });

    it('rechaza una editorial que no existe', () => {
        const errores = validarLibro(
            { ...libroValido, id_editorial: 999 },
            EDITORIALES_VALIDAS,
        );
        expect(errores.id_editorial).toBeTruthy();
    });

    it('rechaza un año fuera del rango permitido', () => {
        const errores = validarLibro(
            { ...libroValido, anioPublicacion: '1200' },
            EDITORIALES_VALIDAS,
        );
        expect(errores.anioPublicacion).toBeTruthy();
    });

    it('rechaza un título demasiado corto', () => {
        const errores = validarLibro(
            { ...libroValido, titulo: 'A' },
            EDITORIALES_VALIDAS,
        );
        expect(errores.titulo).toBeTruthy();
    });

    it('rechaza una categoría demasiado corta', () => {
        const errores = validarLibro(
            { ...libroValido, categoria: 'X' },
            EDITORIALES_VALIDAS,
        );
        expect(errores.categoria).toBeTruthy();
    });

    it('acepta un formulario de libro correcto', () => {
        expect(validarLibro(libroValido, EDITORIALES_VALIDAS)).toEqual({});
    });
});

describe('Reglas del dominio: editorial', () => {
    it('rechaza un nombre con menos de 3 caracteres', () => {
        expect(validarEditorial({ nombre: 'Al' }).nombre).toBeTruthy();
    });

    it('rechaza un nombre en blanco', () => {
        expect(validarEditorial({ nombre: '   ' }).nombre).toBeTruthy();
    });

    it('acepta un nombre válido', () => {
        expect(validarEditorial({ nombre: 'Alfaguara' })).toEqual({});
    });
});

// Etapa 16: funciones puras nuevas (autor y ejemplar).
describe('Reglas del dominio: autor', () => {
    it('rechaza un nombre con menos de 3 caracteres', () => {
        expect(validarAutor({ nombre: 'Al' }).nombre).toBeTruthy();
    });

    it('rechaza un nombre en blanco', () => {
        expect(validarAutor({ nombre: '   ' }).nombre).toBeTruthy();
    });

    it('acepta un nombre válido', () => {
        expect(validarAutor({ nombre: 'Gabriel García Márquez' })).toEqual({});
    });
});

describe('Reglas del dominio: ejemplar', () => {
    const LIBROS_VALIDOS = [1, 2, 3];

    it('rechaza un código demasiado corto', () => {
        const errores = validarEjemplar({ codigo: 'EJ', idLibro: 1 }, LIBROS_VALIDOS);
        expect(errores.codigo).toBeTruthy();
    });

    it('rechaza un código con caracteres no permitidos', () => {
        const errores = validarEjemplar({ codigo: 'EJ 007/Ñ', idLibro: 1 }, LIBROS_VALIDOS);
        expect(errores.codigo).toBeTruthy();
    });

    it('rechaza un libro que no existe en la lista', () => {
        const errores = validarEjemplar({ codigo: 'EJ-0001', idLibro: 999 }, LIBROS_VALIDOS);
        expect(errores.idLibro).toBeTruthy();
    });

    it('rechaza no haber elegido libro', () => {
        const errores = validarEjemplar({ codigo: 'EJ-0001', idLibro: null }, LIBROS_VALIDOS);
        expect(errores.idLibro).toBeTruthy();
    });

    it('acepta un ejemplar correcto', () => {
        expect(validarEjemplar({ codigo: 'EJ-0001', idLibro: 2 }, LIBROS_VALIDOS)).toEqual({});
    });
});

// Etapa 16, bloque 3: usuarios y fichas de lector.
describe('Reglas del dominio: usuario', () => {
    const ROLES = [1, 2, 3];
    const base = {
        idRol: 3,
        nombreCompleto: 'Ana María Torres',
        username: 'ana.torres',
        password: 'bibliosmart123',
        confirmacion: 'bibliosmart123',
        estado: 'ACTIVO',
    };

    it('acepta un usuario completo en el alta', () => {
        expect(validarUsuario(base, ROLES, true)).toEqual({});
    });

    it('rechaza un rol que no está en la lista', () => {
        expect(validarUsuario({ ...base, idRol: 99 }, ROLES, true).idRol).toBeTruthy();
    });

    it('rechaza un nombre de usuario con espacios', () => {
        expect(validarUsuario({ ...base, username: 'ana torres' }, ROLES, true).username)
            .toBeTruthy();
    });

    it('rechaza una contraseña demasiado corta', () => {
        expect(validarUsuario(
            { ...base, password: 'corta', confirmacion: 'corta' },
            ROLES,
            true,
        ).password).toBeTruthy();
    });

    it('rechaza una confirmación distinta', () => {
        expect(validarUsuario({ ...base, confirmacion: 'otraClave123' }, ROLES, true).confirmacion)
            .toBeTruthy();
    });

    it('exige contraseña en el alta', () => {
        expect(validarUsuario(
            { ...base, password: '', confirmacion: '' },
            ROLES,
            true,
        ).password).toBeTruthy();
    });

    it('permite dejar la contraseña vacía al editar', () => {
        expect(validarUsuario(
            { ...base, password: '', confirmacion: '' },
            ROLES,
            false,
        )).toEqual({});
    });

    it('rechaza una confirmación sin contraseña al editar', () => {
        expect(validarUsuario(
            { ...base, password: '', confirmacion: 'soloConfirmacion' },
            ROLES,
            false,
        ).confirmacion).toBeTruthy();
    });

    it('rechaza un estado desconocido', () => {
        expect(validarUsuario({ ...base, estado: 'BORRADO' }, ROLES, true).estado).toBeTruthy();
    });
});

describe('Reglas del dominio: lector', () => {
    const USUARIOS = [5, 8];
    const base = { idUsuario: 5, nroLector: 'LEC-001', datosContacto: 'ana@correo.com' };

    it('acepta una ficha correcta', () => {
        expect(validarLector(base, USUARIOS)).toEqual({});
    });

    it('rechaza un usuario que no está en la lista de candidatos', () => {
        expect(validarLector({ ...base, idUsuario: 7 }, USUARIOS).idUsuario).toBeTruthy();
    });

    it('rechaza un número de lector con espacios', () => {
        expect(validarLector({ ...base, nroLector: 'LEC 001' }, USUARIOS).nroLector)
            .toBeTruthy();
    });

    it('rechaza un contacto demasiado corto', () => {
        expect(validarLector({ ...base, datosContacto: 'abc' }, USUARIOS).datosContacto)
            .toBeTruthy();
    });

    it('al editar no exige usuario (el PUT no lo cambia)', () => {
        expect(validarLector({ ...base, idUsuario: null }, [], false)).toEqual({});
    });
});

describe('Reglas del dominio: rol', () => {
    it('acepta un rol con nombre y descripción', () => {
        expect(validarRol({ nombreRol: 'AUXILIAR', descripcion: 'Apoya en mostrador' }))
            .toEqual({});
    });

    it('rechaza un nombre demasiado corto', () => {
        expect(validarRol({ nombreRol: 'AB', descripcion: '' }).nombreRol).toBeTruthy();
    });

    it('rechaza símbolos que romperían el ROLE_ del JWT', () => {
        expect(validarRol({ nombreRol: 'ADMIN@X', descripcion: '' }).nombreRol).toBeTruthy();
    });

    it('admite tildes y espacios', () => {
        expect(validarRol({ nombreRol: 'BIBLIOTECARIO JEFE', descripcion: '' })).toEqual({});
        expect(validarRol({ nombreRol: 'AUXILIAR TÉCNICO', descripcion: '' })).toEqual({});
    });

    it('rechaza una descripción demasiado larga', () => {
        expect(validarRol({ nombreRol: 'AUXILIAR', descripcion: 'x'.repeat(501) }).descripcion)
            .toBeTruthy();
    });
});

describe('Reglas del dominio: sanción manual', () => {
    const LECTORES = [1, 2];

    it('acepta una sanción sin fecha de fin', () => {
        expect(validarSancion({ idLector: 1, motivo: 'Daño en la cubierta', fechaFinal: '' }, LECTORES))
            .toEqual({});
    });

    it('acepta una fecha de fin real', () => {
        expect(validarSancion(
            { idLector: 1, motivo: 'Devolución tardía', fechaFinal: '2026-12-31' },
            LECTORES,
        )).toEqual({});
    });

    it('rechaza un lector que no está en la lista', () => {
        expect(validarSancion(
            { idLector: 9, motivo: 'Daño en la cubierta', fechaFinal: '' },
            LECTORES,
        ).idLector).toBeTruthy();
    });

    it('rechaza un motivo demasiado corto', () => {
        expect(validarSancion({ idLector: 1, motivo: 'x', fechaFinal: '' }, LECTORES).motivo)
            .toBeTruthy();
    });

    it('rechaza un formato de fecha distinto de AAAA-MM-DD', () => {
        expect(validarSancion(
            { idLector: 1, motivo: 'Devolución tardía', fechaFinal: '31/12/2026' },
            LECTORES,
        ).fechaFinal).toBeTruthy();
    });

    it('rechaza una fecha que no existe', () => {
        expect(esFechaISOValida('2026-02-31')).toBe(false);
        expect(esFechaISOValida('2026-02-28')).toBe(true);
        expect(esFechaISOValida('2024-02-29')).toBe(true);
    });

    it('acepta un importe con dos decimales o con coma', () => {
        expect(validarSancion(
            { idLector: 1, motivo: 'Devolución tardía', fechaFinal: '', monto: '15.50' },
            LECTORES,
        )).toEqual({});
        expect(validarSancion(
            { idLector: 1, motivo: 'Devolución tardía', fechaFinal: '', monto: '15,5' },
            LECTORES,
        )).toEqual({});
    });

    it('acepta el importe vacío (sanción solo de bloqueo)', () => {
        expect(validarSancion(
            { idLector: 1, motivo: 'Devolución tardía', fechaFinal: '', monto: '  ' },
            LECTORES,
        )).toEqual({});
    });

    it('rechaza un importe en cero o negativo', () => {
        expect(validarSancion(
            { idLector: 1, motivo: 'Devolución tardía', fechaFinal: '', monto: '0' },
            LECTORES,
        ).monto).toBeTruthy();
        expect(validarSancion(
            { idLector: 1, motivo: 'Devolución tardía', fechaFinal: '', monto: '-5' },
            LECTORES,
        ).monto).toBeTruthy();
    });

    it('rechaza un importe con más de dos decimales o texto', () => {
        expect(validarSancion(
            { idLector: 1, motivo: 'Devolución tardía', fechaFinal: '', monto: '15.555' },
            LECTORES,
        ).monto).toBeTruthy();
        expect(validarSancion(
            { idLector: 1, motivo: 'Devolución tardía', fechaFinal: '', monto: 'quince' },
            LECTORES,
        ).monto).toBeTruthy();
    });
});
