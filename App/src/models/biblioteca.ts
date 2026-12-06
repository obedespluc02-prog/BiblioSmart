export type Editorial = {
    id: number;
    nombre: string;
};

export type Libro = {
    id: string;
    titulo: string;
    categoria: string;
    isbn: number;
    anioPublicacion: number;
    id_editorial: number;
};

// Define las secciones disponibles para la interfaz de la aplicación
export type Seccion = 'editoriales' | 'libros';
