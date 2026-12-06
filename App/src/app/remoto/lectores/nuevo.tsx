import { useCallback, useMemo, useState } from 'react';
import { useFocusEffect, useLocalSearchParams, useRouter } from 'expo-router';
import { ActivityIndicator, Alert, StyleSheet, Text, View } from 'react-native';
import { LectorForm, type CuentaNueva, type UsuarioOpcion } from '../../../components/LectorForm';
import { lectoresApi } from '../../../infra/http/lectoresApi';
import { usuariosApi } from '../../../infra/http/usuariosApi';
import { rolesApi } from '../../../infra/http/rolesApi';
import type { LectorFormValue } from '../../../domain/validaciones';
import { leerIdPositivo } from '../../../utils/routeParams';
import { PALETTE } from '../../../theme/palette';

/**
 * Ruta /remoto/lectores/nuevo : alta unificada de la ficha de lector.
 *
 * Dos caminos en la misma pantalla:
 *   1. Crear cuenta nueva -> POST /api/usuarios (rol LECTOR) y después POST /api/lectores.
 *   2. Usar una cuenta existente sin ficha -> solo POST /api/lectores.
 *
 * Si el usuario se crea pero la ficha falla (por ejemplo, número de lector
 * repetido), la cuenta queda y se puede reintentar con el segundo camino.
 * Acepta `?idUsuario=N` para llegar desde el atajo de la lista de usuarios.
 */
export default function NuevoLectorRemoto() {
    const { idUsuario } = useLocalSearchParams<{ idUsuario?: string }>();
    const router = useRouter();
    const preelegido = leerIdPositivo(idUsuario);

    const [usuarios, setUsuarios] = useState<UsuarioOpcion[]>([]);
    const [codigosExistentes, setCodigosExistentes] = useState<string[]>([]);
    const [idRolLector, setIdRolLector] = useState<number | null>(null);
    const [cargando, setCargando] = useState(true);
    const [guardando, setGuardando] = useState(false);
    const [error, setError] = useState('');

    const cargar = useCallback(async () => {
        setCargando(true);
        setError('');
        try {
            const [listaUsuarios, listaLectores, listaRoles] = await Promise.all([
                usuariosApi.listar(),
                lectoresApi.listar(),
                rolesApi.listar(),
            ]);
            const conFicha = new Set(
                listaLectores
                    .map(lector => lector.idUsuario)
                    .filter((id): id is number => id !== null),
            );
            setUsuarios(listaUsuarios.filter(usuario => !conFicha.has(usuario.id)));
            setCodigosExistentes(listaLectores.map(lector => lector.nroLector));
            setIdRolLector(listaRoles.find(rol => rol.nombreRol === 'LECTOR')?.id ?? null);
        } catch (e) {
            setError(e instanceof Error ? e.message : 'Error inesperado');
        } finally {
            setCargando(false);
        }
    }, []);

    useFocusEffect(useCallback(() => { void cargar(); }, [cargar]));

    const inicial = useMemo<LectorFormValue>(() => ({
        idUsuario: preelegido && usuarios.some(u => u.id === preelegido) ? preelegido : null,
        nroLector: '',
        datosContacto: '',
    }), [preelegido, usuarios]);

    async function guardar(valor: LectorFormValue, cuenta?: CuentaNueva) {
        if (guardando) return;
        setGuardando(true);
        try {
            let idUsuario = valor.idUsuario;

            if (cuenta) {
                if (idRolLector === null) {
                    Alert.alert(
                        'Falta el rol LECTOR',
                        'El servidor no devolvió el rol LECTOR. No se puede crear la cuenta desde aquí.',
                    );
                    return;
                }
                const usuario = await usuariosApi.crear({
                    idRol: idRolLector,
                    nombreCompleto: cuenta.nombreCompleto,
                    estado: 'ACTIVO',
                    username: cuenta.username,
                    password: cuenta.password,
                });
                idUsuario = usuario.id;
            }

            if (idUsuario === null) {
                Alert.alert('Falta la cuenta', 'Elige una cuenta existente o crea una nueva.');
                return;
            }

            try {
                await lectoresApi.crear(idUsuario, {
                    nroLector: valor.nroLector,
                    datosContacto: valor.datosContacto,
                });
            } catch (e) {
                if (cuenta) {
                    const motivo = e instanceof Error ? e.message : 'Error inesperado';
                    Alert.alert(
                        'Cuenta creada, ficha pendiente',
                        `La cuenta @${cuenta.username} se creó, pero la ficha de lector falló: ${motivo}\n\nYa puedes reintentar con «Usar cuenta existente».`,
                    );
                    // La cuenta nueva ya aparece en la lista de candidatos.
                    await cargar();
                    return;
                }
                throw e;
            }

            // Alta -> lista, sin duplicarla en el historial (regla del proyecto).
            if (router.canGoBack()) router.back();
            else router.replace('/remoto/lectores');
        } catch (e) {
            Alert.alert('No se guardó', e instanceof Error ? e.message : 'Error inesperado');
        } finally {
            setGuardando(false);
        }
    }

    if (cargando) {
        return <View style={styles.centro}>
            <ActivityIndicator size="large" color={PALETTE.acento} />
        </View>;
    }

    return <View style={styles.contenido}>
        {!!error && <Text accessibilityRole="alert" style={styles.error}>{error}</Text>}
        {!error && <LectorForm
            key={preelegido ?? 'sin-atajo'}
            usuariosDisponibles={usuarios}
            valorInicial={inicial}
            codigosExistentes={codigosExistentes}
            permitirCuentaNueva
            idRolLector={idRolLector}
            textoBoton="Guardar en PostgreSQL"
            alGuardar={(v, cuenta) => void guardar(v, cuenta)}
        />}
        {guardando && <ActivityIndicator color={PALETTE.acento} />}
        {guardando && <Text style={styles.aviso}>Enviando al servidor...</Text>}
    </View>;
}

const styles = StyleSheet.create({
    contenido: { flex: 1 },
    centro: { flex: 1, justifyContent: 'center', alignItems: 'center' },
    error: { padding: 18, color: PALETTE.error },
    aviso: { textAlign: 'center', color: PALETTE.secundario },
});
