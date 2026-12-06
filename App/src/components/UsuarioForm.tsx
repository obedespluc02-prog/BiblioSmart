import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import {
    ESTADOS_USUARIO_VALIDOS,
    validarUsuario,
    type UsuarioFormErrores,
    type UsuarioFormValue,
} from '../domain/validaciones';
import { Boton } from './Boton';
import { PALETTE } from '../theme/palette';

/**
 * Rol mínimo que necesita el formulario. Es un tipo estructural: el `RolDto`
 * del adaptador REST encaja sin que un componente de UI dependa de `infra/`.
 */
export type RolOpcion = {
    id: number;
    nombreRol: string;
    descripcion: string | null;
};

type Props = {
    roles: RolOpcion[];
    valorInicial?: UsuarioFormValue;
    /** true en el alta (contraseña obligatoria) y false en la edición (opcional). */
    exigirPassword: boolean;
    textoBoton: string;
    alGuardar: (valor: UsuarioFormValue) => void;
};

const VACIO: UsuarioFormValue = {
    idRol: null,
    nombreCompleto: '',
    username: '',
    password: '',
    confirmacion: '',
    estado: 'ACTIVO',
};

/**
 * Formulario compartido para alta y edición de usuarios.
 *
 * El rol se elige de la lista real de GET /api/roles: el móvil nunca inventa un
 * id de rol. La contraseña solo viaja en esta petición y el backend la cifra con
 * BCrypt; la app nunca la lee de vuelta (UsuarioResponse no la incluye).
 */
export function UsuarioForm({
    roles,
    valorInicial = VACIO,
    exigirPassword,
    textoBoton,
    alGuardar,
}: Props) {
    const [valor, setValor] = useState<UsuarioFormValue>(valorInicial);
    const [errores, setErrores] = useState<UsuarioFormErrores>({});

    const idsRoles = roles.map(rol => rol.id);

    function cambiar<C extends keyof UsuarioFormValue>(campo: C, dato: UsuarioFormValue[C]) {
        setValor(actual => ({ ...actual, [campo]: dato }));
    }

    function guardar() {
        const limpio: UsuarioFormValue = {
            ...valor,
            nombreCompleto: valor.nombreCompleto.trim(),
            username: valor.username.trim(),
        };
        const encontrados = validarUsuario(limpio, idsRoles, exigirPassword);
        setErrores(encontrados);
        if (Object.keys(encontrados).length > 0) return;
        alGuardar(limpio);
    }

    return <ScrollView contentContainerStyle={styles.contenido} keyboardShouldPersistTaps="handled">
        <Text style={styles.etiqueta}>ROL</Text>
        {roles.length === 0 && (
            <Text style={styles.vacio}>No se pudieron cargar los roles del servidor.</Text>
        )}
        {roles.map(rol => {
            const elegido = valor.idRol === rol.id;
            return <Pressable
                key={rol.id}
                accessibilityRole="radio"
                accessibilityState={{ selected: elegido }}
                onPress={() => cambiar('idRol', rol.id)}
                style={[styles.opcion, elegido && styles.opcionElegida]}
            >
                <Text style={[styles.opcionTitulo, elegido && styles.opcionTituloElegida]}>
                    {rol.nombreRol}
                </Text>
                {!!rol.descripcion && <Text style={styles.opcionDato}>{rol.descripcion}</Text>}
            </Pressable>;
        })}
        {errores.idRol && <Text accessibilityRole="alert" style={styles.errorCampo}>{errores.idRol}</Text>}

        <Text style={styles.etiqueta}>NOMBRE COMPLETO</Text>
        <TextInput
            accessibilityLabel="Nombre completo"
            placeholder="Ej.: Ana María Torres"
            value={valor.nombreCompleto}
            onChangeText={texto => cambiar('nombreCompleto', texto)}
            autoCapitalize="words"
            maxLength={160}
            style={styles.entrada}
        />
        {errores.nombreCompleto && (
            <Text accessibilityRole="alert" style={styles.errorCampo}>{errores.nombreCompleto}</Text>
        )}

        <Text style={styles.etiqueta}>USUARIO (LOGIN)</Text>
        <TextInput
            accessibilityLabel="Nombre de usuario"
            placeholder="Ej.: ana.torres"
            value={valor.username}
            onChangeText={texto => cambiar('username', texto)}
            autoCapitalize="none"
            autoCorrect={false}
            maxLength={40}
            style={styles.entrada}
        />
        {errores.username && (
            <Text accessibilityRole="alert" style={styles.errorCampo}>{errores.username}</Text>
        )}

        <Text style={styles.etiqueta}>
            {exigirPassword ? 'CONTRASEÑA' : 'NUEVA CONTRASEÑA (OPCIONAL)'}
        </Text>
        <TextInput
            accessibilityLabel="Contraseña"
            placeholder={exigirPassword ? 'Mínimo 8 caracteres' : 'Déjala vacía para conservar la actual'}
            value={valor.password}
            onChangeText={texto => cambiar('password', texto)}
            secureTextEntry
            autoCapitalize="none"
            autoCorrect={false}
            maxLength={72}
            style={styles.entrada}
        />
        {errores.password && (
            <Text accessibilityRole="alert" style={styles.errorCampo}>{errores.password}</Text>
        )}

        <Text style={styles.etiqueta}>CONFIRMAR CONTRASEÑA</Text>
        <TextInput
            accessibilityLabel="Confirmar contraseña"
            placeholder="Repite la contraseña"
            value={valor.confirmacion}
            onChangeText={texto => cambiar('confirmacion', texto)}
            secureTextEntry
            autoCapitalize="none"
            autoCorrect={false}
            maxLength={72}
            style={styles.entrada}
        />
        {errores.confirmacion && (
            <Text accessibilityRole="alert" style={styles.errorCampo}>{errores.confirmacion}</Text>
        )}

        <Text style={styles.etiqueta}>ESTADO</Text>
        <View style={styles.fila}>
            {ESTADOS_USUARIO_VALIDOS.map(estado => {
                const elegido = valor.estado === estado;
                return <Pressable
                    key={estado}
                    accessibilityRole="radio"
                    accessibilityState={{ selected: elegido }}
                    onPress={() => cambiar('estado', estado)}
                    style={[styles.chip, elegido && styles.chipElegido]}
                >
                    <Text style={[styles.chipTexto, elegido && styles.chipTextoElegido]}>
                        {estado}
                    </Text>
                </Pressable>;
            })}
        </View>
        {errores.estado && (
            <Text accessibilityRole="alert" style={styles.errorCampo}>{errores.estado}</Text>
        )}

        <Boton titulo={textoBoton} onPress={guardar} estilo={styles.boton} />

        <Text style={styles.ayuda}>
            Un usuario INACTIVO no puede iniciar sesión. El campo de contraseña solo
            se envía en esta petición: el backend la cifra con BCrypt y nunca la
            devuelve. Para que este usuario pueda pedir prestado, después hay que
            crearle una ficha en Lectores.
        </Text>
    </ScrollView>;
}

const styles = StyleSheet.create({
    contenido: { padding: 18, paddingBottom: 55 },
    etiqueta: { fontWeight: '800', color: PALETTE.principal, marginTop: 18, marginBottom: 8 },
    entrada: {
        backgroundColor: PALETTE.superficie,
        padding: 13,
        borderWidth: 1,
        borderColor: PALETTE.borde,
        borderRadius: 10,
        color: PALETTE.principal,
    },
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
    fila: { flexDirection: 'row', gap: 8 },
    chip: {
        borderWidth: 1,
        borderColor: PALETTE.borde,
        backgroundColor: PALETTE.superficie,
        borderRadius: 999,
        paddingHorizontal: 16,
        paddingVertical: 9,
    },
    chipElegido: { backgroundColor: PALETTE.acentoClaro, borderColor: PALETTE.acento },
    chipTexto: { color: PALETTE.secundario, fontWeight: '700', fontSize: 12 },
    chipTextoElegido: { color: PALETTE.acento },
    errorCampo: { color: PALETTE.error, marginTop: 5, fontSize: 13 },
    // El aspecto lo aporta <Boton>; aquí solo la separación superior.
    boton: { marginTop: 26 },
    vacio: { color: PALETTE.secundario, marginBottom: 8 },
    ayuda: { marginTop: 16, color: PALETTE.secundario, lineHeight: 21 },
});
