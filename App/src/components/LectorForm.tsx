import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import {
    validarLector,
    validarUsuario,
    type LectorFormErrores,
    type LectorFormValue,
    type UsuarioFormErrores,
} from '../domain/validaciones';
import {
    PREFIJO_LECTOR,
    conPrefijo,
    siguienteNumero,
    sinPrefijo,
} from '../utils/codigos';
import { PALETTE } from '../theme/palette';
import { Boton } from './Boton';

/**
 * Usuario mínimo que necesita el selector. Es un tipo estructural: el
 * `UsuarioDto` del adaptador REST encaja sin acoplar la UI a `infra/`.
 */
export type UsuarioOpcion = {
    id: number;
    username: string;
    nombreCompleto: string;
    nombreRol: string;
};

/** Datos de la cuenta que se crea junto con la ficha (solo en el alta). */
export type CuentaNueva = {
    nombreCompleto: string;
    username: string;
    password: string;
};

type Props = {
    /** Candidatos del alta: usuarios que todavía no tienen ficha de lector. */
    usuariosDisponibles: UsuarioOpcion[];
    /** En la edición el usuario es fijo: PUT /lectores solo cambia número y contacto. */
    usuarioActual?: { username: string; nombreCompleto: string } | null;
    valorInicial?: LectorFormValue;
    /** Números de lector ya usados, para sugerir el siguiente libre en el alta. */
    codigosExistentes?: readonly string[];
    textoBoton: string;
    /** Habilita el alta unificada: crear la cuenta y la ficha en la misma pantalla. */
    permitirCuentaNueva?: boolean;
    /** id del rol LECTOR (GET /api/roles), necesario para crear la cuenta. */
    idRolLector?: number | null;
    alGuardar: (valor: LectorFormValue, cuenta?: CuentaNueva) => void;
};

const VACIO: LectorFormValue = {
    idUsuario: null,
    nroLector: '',
    datosContacto: '',
};

const CUENTA_VACIA = {
    nombreCompleto: '',
    username: '',
    password: '',
    confirmacion: '',
};

/**
 * Formulario compartido para alta y edición de la ficha de lector.
 *
 * La ficha es lo que habilita pedir prestado: sin ella, /prestamos/mios responde
 * 400. Un usuario puede tener como máximo una ficha (id_usuario único en la tabla).
 *
 * En el alta se puede elegir entre:
 *   - crear una cuenta nueva (usuario + contraseña) y su ficha en un solo paso;
 *   - usar una cuenta que ya exista y todavía no tenga ficha.
 */
export function LectorForm({
    usuariosDisponibles,
    usuarioActual = null,
    valorInicial = VACIO,
    codigosExistentes = [],
    textoBoton,
    permitirCuentaNueva = false,
    idRolLector = null,
    alGuardar,
}: Props) {
    const [valor, setValor] = useState<LectorFormValue>(() => {
        // El prefijo lo pone la app; en el alta se sugiere el siguiente número libre.
        if (valorInicial.nroLector.trim() || !codigosExistentes.length) return valorInicial;
        return {
            ...valorInicial,
            nroLector: conPrefijo(siguienteNumero(codigosExistentes, PREFIJO_LECTOR), PREFIJO_LECTOR),
        };
    });
    const [errores, setErrores] = useState<LectorFormErrores>({});
    const [modo, setModo] = useState<'existente' | 'nueva'>(() => {
        if (!permitirCuentaNueva) return 'existente';
        return usuariosDisponibles.length === 0 ? 'nueva' : 'existente';
    });
    const [cuenta, setCuenta] = useState(CUENTA_VACIA);
    const [erroresCuenta, setErroresCuenta] = useState<UsuarioFormErrores>({});

    const idsPermitidos = usuariosDisponibles.map(usuario => usuario.id);
    const puedeCrearCuenta = permitirCuentaNueva && idRolLector !== null;

    function cambiarCuenta(campo: keyof typeof CUENTA_VACIA, texto: string) {
        setCuenta(actual => ({ ...actual, [campo]: texto }));
        if (Object.keys(erroresCuenta).length > 0) setErroresCuenta({});
    }

    function guardar() {
        const limpio: LectorFormValue = {
            ...valor,
            nroLector: valor.nroLector.trim(),
            datosContacto: valor.datosContacto.trim(),
        };
        // En la edición el usuario es fijo y no se vuelve a validar.
        // En el alta con cuenta nueva el usuario todavía no existe: se crea antes.
        const encontrados = validarLector(limpio, idsPermitidos, !usuarioActual && modo === 'existente');

        let deCuenta: UsuarioFormErrores = {};
        if (!usuarioActual && modo === 'nueva') {
            deCuenta = validarUsuario({
                idRol: idRolLector,
                nombreCompleto: cuenta.nombreCompleto,
                username: cuenta.username,
                password: cuenta.password,
                confirmacion: cuenta.confirmacion,
                estado: 'ACTIVO',
            }, idRolLector === null ? [] : [idRolLector], true);
        }

        setErrores(encontrados);
        setErroresCuenta(deCuenta);
        if (Object.keys(encontrados).length > 0 || Object.keys(deCuenta).length > 0) return;

        alGuardar(
            limpio,
            !usuarioActual && modo === 'nueva'
                ? {
                    nombreCompleto: cuenta.nombreCompleto.trim(),
                    username: cuenta.username.trim(),
                    password: cuenta.password,
                }
                : undefined,
        );
    }

    return <ScrollView contentContainerStyle={styles.contenido} keyboardShouldPersistTaps="handled">
        {usuarioActual ? <>
            <Text style={styles.etiqueta}>USUARIO DE LA FICHA</Text>
            <Text style={styles.fijo}>{usuarioActual.nombreCompleto}</Text>
            <Text style={styles.fijoDato}>@{usuarioActual.username} · no cambia al editar</Text>
        </> : <>
            {permitirCuentaNueva && <>
                <Text style={styles.etiqueta}>CUENTA DE ACCESO</Text>
                <View style={styles.filaModos}>
                    <Pressable
                        accessibilityRole="radio"
                        accessibilityState={{ selected: modo === 'nueva', disabled: !puedeCrearCuenta }}
                        disabled={!puedeCrearCuenta}
                        onPress={() => setModo('nueva')}
                        style={[
                            styles.modo,
                            modo === 'nueva' && styles.modoElegido,
                            !puedeCrearCuenta && styles.deshabilitado,
                        ]}
                    >
                        <Text style={[styles.modoTexto, modo === 'nueva' && styles.modoTextoElegido]}>
                            Crear cuenta nueva
                        </Text>
                    </Pressable>
                    <Pressable
                        accessibilityRole="radio"
                        accessibilityState={{ selected: modo === 'existente', disabled: usuariosDisponibles.length === 0 }}
                        disabled={usuariosDisponibles.length === 0}
                        onPress={() => setModo('existente')}
                        style={[
                            styles.modo,
                            modo === 'existente' && styles.modoElegido,
                            usuariosDisponibles.length === 0 && styles.deshabilitado,
                        ]}
                    >
                        <Text style={[styles.modoTexto, modo === 'existente' && styles.modoTextoElegido]}>
                            Usar cuenta existente
                        </Text>
                    </Pressable>
                </View>
                {!puedeCrearCuenta && <Text style={styles.errorCampo}>
                    No se encontró el rol LECTOR en el servidor: no se puede crear la cuenta desde aquí.
                </Text>}
            </>}

            {modo === 'nueva' ? <>
                <Text style={styles.etiqueta}>NOMBRE COMPLETO</Text>
                <TextInput
                    accessibilityLabel="Nombre completo del lector"
                    placeholder="Ej.: Ana María Torres"
                    value={cuenta.nombreCompleto}
                    onChangeText={texto => cambiarCuenta('nombreCompleto', texto)}
                    autoCapitalize="words"
                    maxLength={160}
                    style={styles.entrada}
                />
                {erroresCuenta.nombreCompleto && (
                    <Text accessibilityRole="alert" style={styles.errorCampo}>{erroresCuenta.nombreCompleto}</Text>
                )}

                <Text style={styles.etiqueta}>USUARIO (LOGIN)</Text>
                <TextInput
                    accessibilityLabel="Nombre de usuario del lector"
                    placeholder="Ej.: ana.torres"
                    value={cuenta.username}
                    onChangeText={texto => cambiarCuenta('username', texto)}
                    autoCapitalize="none"
                    autoCorrect={false}
                    maxLength={40}
                    style={styles.entrada}
                />
                {erroresCuenta.username && (
                    <Text accessibilityRole="alert" style={styles.errorCampo}>{erroresCuenta.username}</Text>
                )}

                <Text style={styles.etiqueta}>CONTRASEÑA</Text>
                <TextInput
                    accessibilityLabel="Contraseña del lector"
                    placeholder="Mínimo 8 caracteres"
                    value={cuenta.password}
                    onChangeText={texto => cambiarCuenta('password', texto)}
                    secureTextEntry
                    autoCapitalize="none"
                    autoCorrect={false}
                    maxLength={72}
                    style={styles.entrada}
                />
                {erroresCuenta.password && (
                    <Text accessibilityRole="alert" style={styles.errorCampo}>{erroresCuenta.password}</Text>
                )}

                <Text style={styles.etiqueta}>CONFIRMAR CONTRASEÑA</Text>
                <TextInput
                    accessibilityLabel="Confirmar contraseña del lector"
                    placeholder="Repite la contraseña"
                    value={cuenta.confirmacion}
                    onChangeText={texto => cambiarCuenta('confirmacion', texto)}
                    secureTextEntry
                    autoCapitalize="none"
                    autoCorrect={false}
                    maxLength={72}
                    style={styles.entrada}
                />
                {erroresCuenta.confirmacion && (
                    <Text accessibilityRole="alert" style={styles.errorCampo}>{erroresCuenta.confirmacion}</Text>
                )}
            </> : <>
                <Text style={styles.etiqueta}>USUARIO SIN FICHA</Text>
                {usuariosDisponibles.length === 0 && (
                    <Text style={styles.vacio}>
                        Todos los usuarios ya tienen ficha. Crea una cuenta nueva arriba
                        o edita una ficha existente.
                    </Text>
                )}
                {usuariosDisponibles.map(usuario => {
                    const elegido = valor.idUsuario === usuario.id;
                    return <Pressable
                        key={usuario.id}
                        accessibilityRole="radio"
                        accessibilityState={{ selected: elegido }}
                        onPress={() => setValor(actual => ({ ...actual, idUsuario: usuario.id }))}
                        style={[styles.opcion, elegido && styles.opcionElegida]}
                    >
                        <Text style={[styles.opcionTitulo, elegido && styles.opcionTituloElegida]}>
                            {usuario.nombreCompleto}
                        </Text>
                        <Text style={styles.opcionDato}>
                            @{usuario.username} · {usuario.nombreRol} · #{usuario.id}
                        </Text>
                    </Pressable>;
                })}
                {errores.idUsuario && (
                    <Text accessibilityRole="alert" style={styles.errorCampo}>{errores.idUsuario}</Text>
                )}
            </>}
        </>}

        <Text style={styles.etiqueta}>NÚMERO DE LECTOR</Text>
        <View style={styles.filaCodigo}>
            <Text style={styles.prefijo}>{PREFIJO_LECTOR}</Text>
            <TextInput
                accessibilityLabel="Número de lector (el prefijo LEC- ya está puesto)"
                placeholder="001"
                value={sinPrefijo(valor.nroLector, PREFIJO_LECTOR)}
                onChangeText={texto => setValor(actual => ({
                    ...actual,
                    nroLector: conPrefijo(texto, PREFIJO_LECTOR),
                }))}
                keyboardType="number-pad"
                maxLength={20 - PREFIJO_LECTOR.length}
                style={styles.entradaSufijo}
            />
        </View>
        {errores.nroLector && (
            <Text accessibilityRole="alert" style={styles.errorCampo}>{errores.nroLector}</Text>
        )}

        <Text style={styles.etiqueta}>DATOS DE CONTACTO</Text>
        <TextInput
            accessibilityLabel="Datos de contacto"
            placeholder="Correo o teléfono"
            value={valor.datosContacto}
            onChangeText={texto => setValor(actual => ({ ...actual, datosContacto: texto }))}
            autoCapitalize="none"
            maxLength={255}
            style={styles.entrada}
        />
        {errores.datosContacto && (
            <Text accessibilityRole="alert" style={styles.errorCampo}>{errores.datosContacto}</Text>
        )}

        <Boton
            titulo={textoBoton}
            onPress={guardar}
            disabled={
                (!usuarioActual && modo === 'existente' && usuariosDisponibles.length === 0)
                || (!usuarioActual && modo === 'nueva' && !puedeCrearCuenta)
            }
            estilo={styles.boton}
        />

        <Text style={styles.ayuda}>
            {permitirCuentaNueva
                ? 'Con «Crear cuenta nueva» la app da de alta el usuario LECTOR y su ficha en un solo paso. Si la ficha falla después de crear la cuenta, la cuenta queda disponible en «Usar cuenta existente» para reintentar.'
                : 'El número de lector no se puede repetir (el backend responde 400 con el motivo) y un usuario solo puede tener una ficha. No se puede borrar una ficha con préstamos, reservas o sanciones: el backend responde 409.'}
        </Text>
    </ScrollView>;
}

const styles = StyleSheet.create({
    contenido: { padding: 18, paddingBottom: 55 },
    etiqueta: { fontWeight: '800', color: PALETTE.principal, marginTop: 18, marginBottom: 8 },
    filaModos: { flexDirection: 'row', gap: 8, marginBottom: 4 },
    modo: {
        flex: 1,
        borderWidth: 1,
        borderColor: PALETTE.borde,
        backgroundColor: PALETTE.superficie,
        borderRadius: 10,
        paddingVertical: 12,
        paddingHorizontal: 8,
    },
    modoElegido: { borderColor: PALETTE.acento, backgroundColor: PALETTE.acentoClaro },
    modoTexto: { color: PALETTE.secundario, fontWeight: '700', textAlign: 'center', fontSize: 12 },
    modoTextoElegido: { color: PALETTE.acento },
    filaCodigo: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: PALETTE.superficie,
        borderWidth: 1,
        borderColor: PALETTE.borde,
        borderRadius: 10,
        paddingLeft: 12,
    },
    prefijo: {
        color: PALETTE.principal,
        fontWeight: '800',
        fontSize: 15,
        letterSpacing: 1,
    },
    entradaSufijo: {
        flex: 1,
        padding: 13,
        color: PALETTE.principal,
        fontSize: 15,
    },
    entrada: {
        backgroundColor: PALETTE.superficie,
        padding: 13,
        borderWidth: 1,
        borderColor: PALETTE.borde,
        borderRadius: 10,
        color: PALETTE.principal,
    },
    fijo: { fontSize: 18, fontWeight: '800', color: PALETTE.principal },
    fijoDato: { color: PALETTE.secundario, marginTop: 3, marginBottom: 6 },
    opcion: {
        backgroundColor: PALETTE.superficie,
        borderWidth: 1,
        borderColor: PALETTE.borde,
        borderRadius: 10,
        padding: 12,
        marginBottom: 8,
    },
    opcionElegida: { borderColor: PALETTE.acento, backgroundColor: PALETTE.acentoClaro },
    opcionTitulo: { color: PALETTE.principal, fontWeight: '700' },
    opcionTituloElegida: { color: PALETTE.acento },
    opcionDato: { color: PALETTE.secundario, fontSize: 12, marginTop: 4 },
    errorCampo: { color: PALETTE.error, marginTop: 5, fontSize: 13 },
    // El aspecto lo aporta <Boton>; aquí solo la separación superior.
    boton: { marginTop: 26 },
    // Lo siguen usando los radios de modo («Crear cuenta nueva» / «Usar cuenta existente»).
    deshabilitado: { opacity: 0.5 },
    vacio: { color: PALETTE.secundario, marginBottom: 8, lineHeight: 20 },
    ayuda: { marginTop: 16, color: PALETTE.secundario, lineHeight: 21 },
});
