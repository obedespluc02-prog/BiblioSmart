/** Reglas puras: se prueban sin Android ni base de datos. */

export type LibroFormValue = {
  id_editorial: number | null;
  titulo: string;
  categoria: string;
  isbn: string;
  anioPublicacion: string;
};
export type LibroFormErrores = Partial<Record<keyof LibroFormValue, string>>;

/** Quita espacios y guiones para comparar contra un patrón canónico. */
export const normalizarIsbn = (isbn: string): string => isbn.replace(/[\s-]/g, '');

export function validarLibro(
  entrada: LibroFormValue,
  idsEditoriales: readonly number[],
): LibroFormErrores {
  const errores: LibroFormErrores = {};
  if (entrada.id_editorial === null || !idsEditoriales.includes(entrada.id_editorial)) {
    errores.id_editorial = 'Selecciona una editorial de la lista.';
  }
  // Se teclea solo con números; si el texto llegara con guiones o espacios, se normaliza igual.
  if (!/^\d{13}$/.test(normalizarIsbn(entrada.isbn))) {
    errores.isbn = 'Escribe 13 dígitos sin guiones (ej.: 9788437604947).';
  }
  // Guía 06: el modelo exige anioPublicacion, así que el formulario también.
  const anio = Number(entrada.anioPublicacion.trim());
  if (!/^\d{4}$/.test(entrada.anioPublicacion.trim()) || anio < 1450 || anio > 2100) {
    errores.anioPublicacion = 'Escribe un año de 4 dígitos entre 1450 y 2100 (ej.: 1967).';
  }
  if (entrada.titulo.trim().length < 2) {
    errores.titulo = 'El título debe contener al menos 2 caracteres.';
  }
  if (entrada.categoria.trim().length < 2) {
    errores.categoria = 'La categoría debe contener al menos 2 caracteres.';
  }
  return errores;
}

export type EditorialFormValue = { nombre: string };
export type EditorialFormErrores = Partial<Record<'nombre', string>>;
export function validarEditorial(entrada: EditorialFormValue): EditorialFormErrores {
  const errores: EditorialFormErrores = {};
  if (entrada.nombre.trim().length < 3) errores.nombre = 'Mínimo 3 caracteres.';
  return errores;
}

/** Etapa 16: el autor solo tiene `nombre` en el dominio, igual que la editorial. */
export type AutorFormValue = { nombre: string };
export type AutorFormErrores = Partial<Record<'nombre', string>>;
export function validarAutor(entrada: AutorFormValue): AutorFormErrores {
  const errores: AutorFormErrores = {};
  const nombre = entrada.nombre.trim();
  if (nombre.length < 3) errores.nombre = 'El nombre debe tener al menos 3 caracteres.';
  else if (nombre.length > 120) errores.nombre = 'El nombre no puede superar 120 caracteres.';
  return errores;
}

/** Etapa 16: código de un ejemplar físico (etiqueta del lomo). */
export type EjemplarFormValue = { codigo: string; idLibro: number | null };
export type EjemplarFormErrores = Partial<Record<keyof EjemplarFormValue, string>>;
export function validarEjemplar(
  entrada: EjemplarFormValue,
  idsLibros: readonly number[],
): EjemplarFormErrores {
  const errores: EjemplarFormErrores = {};
  const codigo = entrada.codigo.trim();
  if (codigo.length < 3) errores.codigo = 'El código debe tener al menos 3 caracteres.';
  else if (!/^[A-Za-z0-9._-]+$/.test(codigo)) {
    errores.codigo = 'Usa solo letras, números, punto, guion o guion bajo.';
  }
  if (entrada.idLibro === null || !idsLibros.includes(entrada.idLibro)) {
    errores.idLibro = 'Selecciona un libro de la lista.';
  }
  return errores;
}

// ---------------------------------------------------------------------------
// Etapa 16: usuarios y lectores
// ---------------------------------------------------------------------------

export const ESTADOS_USUARIO_VALIDOS = ['ACTIVO', 'INACTIVO'] as const;

export type UsuarioFormValue = {
  idRol: number | null;
  nombreCompleto: string;
  username: string;
  password: string;
  confirmacion: string;
  estado: string;
};
export type UsuarioFormErrores = Partial<Record<keyof UsuarioFormValue, string>>;

/**
 * `exigirPassword` es true en el alta y false en la edición: el backend solo
 * cambia la contraseña si se envía una nueva.
 * `idsRoles` viene de GET /api/roles: el móvil nunca inventa un id de rol.
 */
export function validarUsuario(
  entrada: UsuarioFormValue,
  idsRoles: readonly number[],
  exigirPassword: boolean,
): UsuarioFormErrores {
  const errores: UsuarioFormErrores = {};

  if (entrada.idRol === null || !idsRoles.includes(entrada.idRol)) {
    errores.idRol = 'Selecciona un rol de la lista.';
  }

  const nombre = entrada.nombreCompleto.trim();
  if (nombre.length < 5) {
    errores.nombreCompleto = 'Escribe el nombre completo (mínimo 5 caracteres).';
  } else if (nombre.length > 160) {
    errores.nombreCompleto = 'El nombre no puede superar 160 caracteres.';
  }

  const usuario = entrada.username.trim();
  if (!/^[A-Za-z0-9._-]{3,40}$/.test(usuario)) {
    errores.username = 'De 3 a 40 caracteres: letras, números, punto, guion o guion bajo.';
  }

  const clave = entrada.password;
  if (exigirPassword && clave.length === 0) {
    errores.password = 'La contraseña es obligatoria para poder iniciar sesión.';
  } else if (clave.length > 0 && clave.length < 8) {
    errores.password = 'Usa al menos 8 caracteres.';
  }
  if (clave.length > 0 && entrada.confirmacion !== clave) {
    errores.confirmacion = 'Las dos contraseñas no coinciden.';
  } else if (clave.length === 0 && entrada.confirmacion.length > 0) {
    errores.confirmacion = 'Escribe la contraseña nueva o deja ambas casillas vacías.';
  }

  if (!ESTADOS_USUARIO_VALIDOS.includes(entrada.estado as 'ACTIVO' | 'INACTIVO')) {
    errores.estado = 'Elige ACTIVO o INACTIVO.';
  }

  return errores;
}

export type LectorFormValue = {
  idUsuario: number | null;
  nroLector: string;
  datosContacto: string;
};
export type LectorFormErrores = Partial<Record<keyof LectorFormValue, string>>;

/**
 * `exigirUsuario` es true en el alta y false en la edición: PUT /api/lectores/{id}
 * solo cambia número y contacto, así que la ficha conserva su usuario aunque el
 * registro histórico no lo traiga.
 */
export function validarLector(
  entrada: LectorFormValue,
  idsUsuariosPermitidos: readonly number[],
  exigirUsuario = true,
): LectorFormErrores {
  const errores: LectorFormErrores = {};

  if (exigirUsuario
    && (entrada.idUsuario === null || !idsUsuariosPermitidos.includes(entrada.idUsuario))) {
    errores.idUsuario = 'Selecciona un usuario que aún no tenga ficha de lector.';
  }

  const nro = entrada.nroLector.trim();
  if (!/^[A-Za-z0-9-]{3,20}$/.test(nro)) {
    errores.nroLector = 'De 3 a 20 caracteres: letras, números o guion (ej.: LEC-001).';
  }

  const contacto = entrada.datosContacto.trim();
  if (contacto.length < 5) {
    errores.datosContacto = 'Escribe un correo o un teléfono de contacto.';
  } else if (contacto.length > 255) {
    errores.datosContacto = 'El contacto no puede superar 255 caracteres.';
  }

  return errores;
}

// ---------------------------------------------------------------------------
// Etapa 16: roles y sanciones manuales
// ---------------------------------------------------------------------------

export type RolFormValue = { nombreRol: string; descripcion: string };
export type RolFormErrores = Partial<Record<keyof RolFormValue, string>>;

/**
 * El nombre viaja al JWT como ROLE_<NOMBRE>: se admiten letras (con tildes),
 * números, espacio, guion y guion bajo, pero no símbolos raros.
 */
export function validarRol(entrada: RolFormValue): RolFormErrores {
  const errores: RolFormErrores = {};
  const nombre = entrada.nombreRol.trim();
  if (nombre.length < 3) {
    errores.nombreRol = 'El nombre del rol debe tener al menos 3 caracteres.';
  } else if (nombre.length > 100) {
    errores.nombreRol = 'El nombre no puede superar 100 caracteres.';
  } else if (!/^[A-Za-zÁÉÍÓÚÜÑáéíóúüñ0-9 _-]+$/.test(nombre)) {
    errores.nombreRol = 'Usa letras, números, espacio, guion o guion bajo.';
  }
  if (entrada.descripcion.trim().length > 500) {
    errores.descripcion = 'La descripción no puede superar 500 caracteres.';
  }
  return errores;
}

export type SancionFormValue = {
  idLector: number | null;
  motivo: string;
  /** Vacío = sin fecha de fin; el backend la pone al finalizarla. */
  fechaFinal: string;
  /** Importe de la multa en texto; vacío = 0 (solo bloquea). */
  monto?: string;
};
export type SancionFormErrores = Partial<Record<keyof SancionFormValue, string>>;

const FECHA_ISO = /^(\d{4})-(\d{2})-(\d{2})$/;

/** Comprueba que la fecha existe de verdad (rechaza 2026-02-31). */
export function esFechaISOValida(texto: string): boolean {
  const partes = FECHA_ISO.exec(texto);
  if (!partes) return false;
  const anio = Number(partes[1]);
  const mes = Number(partes[2]);
  const dia = Number(partes[3]);
  const fecha = new Date(anio, mes - 1, dia);
  return fecha.getFullYear() === anio && fecha.getMonth() === mes - 1 && fecha.getDate() === dia;
}

export function validarSancion(
  entrada: SancionFormValue,
  idsLectores: readonly number[],
): SancionFormErrores {
  const errores: SancionFormErrores = {};

  if (entrada.idLector === null || !idsLectores.includes(entrada.idLector)) {
    errores.idLector = 'Selecciona el lector sancionado.';
  }

  const motivo = entrada.motivo.trim();
  if (motivo.length < 5) {
    errores.motivo = 'Describe el motivo (mínimo 5 caracteres).';
  } else if (motivo.length > 250) {
    errores.motivo = 'El motivo no puede superar 250 caracteres.';
  }

  const fecha = entrada.fechaFinal.trim();
  if (fecha.length > 0 && !esFechaISOValida(fecha)) {
    errores.fechaFinal = 'Usa una fecha real con formato AAAA-MM-DD (ej.: 2026-12-31).';
  }

  const monto = (entrada.monto ?? '').trim().replace(',', '.');
  if (monto.length > 0) {
    if (!/^\d{1,8}(\.\d{1,2})?$/.test(monto)) {
      errores.monto = 'Escribe un importe con hasta 2 decimales (ej.: 15.50).';
    } else if (Number(monto) <= 0) {
      errores.monto = 'El importe debe ser mayor que 0 o dejarse vacío.';
    }
  }

  return errores;
}
