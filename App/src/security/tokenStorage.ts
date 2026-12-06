import * as SecureStore from 'expo-secure-store';

/**
 * Guía 11: único lugar que habla con SecureStore.
 *
 * SecureStore cifra el valor con el Keystore de Android / Keychain de iOS.
 * Regla: aquí se guarda SOLO el token; nunca la contraseña.
 */
const TOKEN_KEY = 'bibliosmart_access_token';

export const tokenStorage = {
    leer: () => SecureStore.getItemAsync(TOKEN_KEY),
    guardar: (token: string) => SecureStore.setItemAsync(TOKEN_KEY, token),
    borrar: () => SecureStore.deleteItemAsync(TOKEN_KEY),
};
