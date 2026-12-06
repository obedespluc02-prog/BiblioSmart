import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react';
import { iniciarSesion as iniciarSesionRemota } from '../infra/http/authApi';
import { configurarNoAutorizado, configurarToken } from '../infra/http/apiClient';
import { esAdministrador, puedeEscribir, sesionApi, type PerfilDto } from '../infra/http/sesionApi';
import { inicializarServidor, asegurarServidor } from '../infra/http/servidorLocal';
import { tokenStorage } from '../security/tokenStorage';

type AuthContextValue = {
    token: string | null;
    /** Datos que devuelve GET /api/auth/me: rol, nombre y ficha de lector (si la tiene). */
    perfil: PerfilDto | null;
    /** true solo para BIBLIOTECARIO y ADMINISTRADOR: quién puede crear, editar y borrar. */
    esPersonal: boolean;
    /** true solo para ADMINISTRADOR: módulos de configuración del sistema. */
    esAdministrador: boolean;
    cargando: boolean;
    /** true mientras se busca el backend en la red antes de iniciar sesión. */
    buscandoServidor: boolean;
    iniciarSesion: (usuario: string, contrasena: string) => Promise<void>;
    cerrarSesion: () => Promise<void>;
    restaurarSesion: () => Promise<void>;
    refrescarPerfil: () => Promise<void>;
};

/**
 * Guía 11: estado de sesión compartido.
 * - restaura el token guardado al abrir la app;
 * - inicia sesión contra POST /api/auth/login;
 * - consulta GET /api/auth/me para conocer el rol real del token;
 * - cierra sesión borrando el token de SecureStore;
 * - si el backend responde 401, la sesión se cierra y el guard vuelve a /login.
 *
 * El rol se usa SOLO para decidir qué se muestra. La autorización de verdad la
 * aplica Spring: ocultar un botón no protege nada, pero tampoco tiene sentido
 * ofrecerle a un lector acciones que el backend va a rechazar con 403.
 */
const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
    const [token, setToken] = useState<string | null>(null);
    const [perfil, setPerfil] = useState<PerfilDto | null>(null);
    const [cargando, setCargando] = useState(true);
    const [buscandoServidor, setBuscandoServidor] = useState(false);

    const cerrarSesion = useCallback(async () => {
        configurarToken(null);
        setToken(null);
        setPerfil(null);
        try {
            await tokenStorage.borrar();
        } catch {
            // En un entorno sin SecureStore (por ejemplo web) la sesión en memoria ya se cerró.
        }
    }, []);

    const refrescarPerfil = useCallback(async () => {
        const perfilServidor = await sesionApi.perfil();
        setPerfil(perfilServidor);
    }, []);

    const restaurarSesion = useCallback(async () => {
        try {
            // Bloque 14: la dirección del backend vive en el teléfono, no en el APK.
            await inicializarServidor();
            const guardado = await tokenStorage.leer();
            if (!guardado) {
                configurarToken(null);
                setToken(null);
                setPerfil(null);
                return;
            }
            configurarToken(guardado);
            setToken(guardado);
            // Bloque 16: si la PC cambió de IP, la sesión guardada necesita una
            // dirección nueva antes de pedir el perfil.
            await asegurarServidor();
            try {
                setPerfil(await sesionApi.perfil());
            } catch {
                // Sin red o token vencido: se conserva el token, pero sin perfil la
                // app trata la sesión como no escribible. Un 401 ya cerró sesión.
                setPerfil(null);
            }
        } catch {
            configurarToken(null);
            setToken(null);
            setPerfil(null);
        } finally {
            setCargando(false);
        }
    }, []);

    useEffect(() => {
        // restaurarSesion es async: los setState ocurren después de leer SecureStore.
        // La regla del lint la marca de forma conservadora; se silencia solo esta llamada.
        // eslint-disable-next-line react-hooks/set-state-in-effect
        void restaurarSesion();
    }, [restaurarSesion]);

    useEffect(() => {
        // Un 401 significa token vencido, alterado o ausente: se vuelve a autenticar.
        configurarNoAutorizado(() => {
            void cerrarSesion();
        });
        return () => configurarNoAutorizado(null);
    }, [cerrarSesion]);

    async function iniciarSesion(usuario: string, contrasena: string) {
        // Bloque 16: el usuario no escribe la IP. Si la dirección guardada ya no
        // responde, se busca el backend en la red antes de mandar las credenciales.
        setBuscandoServidor(true);
        let servidor: string | null = null;
        try {
            servidor = await asegurarServidor();
        } finally {
            setBuscandoServidor(false);
        }
        if (!servidor) {
            throw new Error(
                'No se encontró el servidor. Comprueba que la PC esté encendida, que el ' +
                'backend esté arrancado y que el teléfono esté en la misma red Wi-Fi.',
            );
        }

        const respuesta = await iniciarSesionRemota(usuario, contrasena);
        await tokenStorage.guardar(respuesta.accessToken);
        configurarToken(respuesta.accessToken);
        setToken(respuesta.accessToken);
        try {
            setPerfil(await sesionApi.perfil());
        } catch {
            // El login ya es válido; sin perfil solo se ocultan las acciones de escritura.
            setPerfil(null);
        }
    }

    return (
        <AuthContext.Provider
            value={{
                token,
                perfil,
                esPersonal: puedeEscribir(perfil),
                esAdministrador: esAdministrador(perfil),
                cargando,
                buscandoServidor,
                iniciarSesion,
                cerrarSesion,
                restaurarSesion,
                refrescarPerfil,
            }}
        >
            {children}
        </AuthContext.Provider>
    );
}

export function useAuth(): AuthContextValue {
    const contexto = useContext(AuthContext);
    if (!contexto) throw new Error('useAuth requiere AuthProvider en _layout.tsx');
    return contexto;
}
