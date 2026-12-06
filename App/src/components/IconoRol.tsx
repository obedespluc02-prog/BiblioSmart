import { Image } from 'expo-image';

/**
 * Ilustración del rol del usuario (assets/images/roles).
 *
 * Se usa donde la app muestra la identidad de la sesión: la bienvenida con
 * sesión activa y la tarjeta de perfil del área remota. El rol ADMIN se trata
 * como ADMINISTRADOR porque comparte los mismos permisos.
 */
const ICONOS = {
    LECTOR: require('../../assets/images/roles/rol-lector.png'),
    BIBLIOTECARIO: require('../../assets/images/roles/rol-bibliotecario.png'),
    ADMINISTRADOR: require('../../assets/images/roles/rol-administrador.png'),
} as const;

function claveDeRol(rol: string | null | undefined) {
    if (rol === 'ADMINISTRADOR' || rol === 'ADMIN') return 'ADMINISTRADOR';
    if (rol === 'BIBLIOTECARIO') return 'BIBLIOTECARIO';
    return 'LECTOR';
}

type Props = {
    rol: string | null | undefined;
    /** Lado del cuadrado en puntos (por defecto 80). */
    tamano?: number;
};

export function IconoRol({ rol, tamano = 80 }: Props) {
    return (
        <Image
            source={ICONOS[claveDeRol(rol)]}
            style={{ width: tamano, height: tamano }}
            contentFit="contain"
            accessible={false}
        />
    );
}
