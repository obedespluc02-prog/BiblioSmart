/**
 * Búsqueda de libros en el catálogo.
 *
 * Es lógica pura (sin React Native ni red) para probarla con Vitest y para que la
 * pantalla no repita comparaciones. Se busca en título, categoría, autor,
 * editorial e ISBN, sin distinguir mayúsculas ni tildes.
 */

export type LibroBuscable = {
    titulo: string;
    categoria: string;
    isbn: number | string;
    autores: readonly string[];
    editorial: string;
};

/** Minúsculas y sin tildes: «García» y «garcia» se consideran iguales. */
export function normalizarBusqueda(texto: string): string {
    return texto
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .toLowerCase()
        .trim();
}

/**
 * Devuelve los libros que contienen TODOS los términos de la consulta.
 * Sin consulta devuelve una copia de la lista original.
 *
 * Ejemplos:
 *   "garcia"          -> libros de cualquier autor que contenga «garcía»
 *   "novela garcia"   -> novelas de García (los dos términos deben aparecer)
 *   "9788437604947"   -> el libro con ese ISBN
 */
export function filtrarLibros<T extends LibroBuscable>(
    libros: readonly T[],
    consulta: string,
): T[] {
    const terminos = normalizarBusqueda(consulta).split(/\s+/).filter(Boolean);
    if (terminos.length === 0) return [...libros];

    return libros.filter(libro => {
        const texto = normalizarBusqueda([
            libro.titulo,
            libro.categoria,
            libro.editorial,
            String(libro.isbn),
            ...libro.autores,
        ].join(' '));
        return terminos.every(termino => texto.includes(termino));
    });
}
