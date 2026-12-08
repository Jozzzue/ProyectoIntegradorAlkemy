import { createSlice, type PayloadAction } from "@reduxjs/toolkit";

export type Rol = "cooperativa" | "comprador";

export interface Sesion {
  token: string;
  rol: Rol;
  cooperativaId: number | null;
}

export interface EstadoAuth {
  token: string | null;
  rol: Rol | null;
  cooperativaId: number | null;
}

const sesionVacia: EstadoAuth = {
  token: null,
  rol: null,
  cooperativaId: null,
};

/**
 * Comprueba que un valor guardado tenga la forma de una sesión admitida.
 *
 * @param valor Valor obtenido del almacenamiento de sesión.
 * @returns `true` si contiene token, rol e identificador compatibles.
 */
function esSesion(valor: unknown): valor is Sesion {
  if (typeof valor !== "object" || valor === null || Array.isArray(valor)) {
    return false;
  }

  const sesion = valor as Record<string, unknown>;

  return (
    typeof sesion.token === "string" &&
    sesion.token.length > 0 &&
    (sesion.rol === "cooperativa" || sesion.rol === "comprador") &&
    (sesion.cooperativaId === null ||
      (typeof sesion.cooperativaId === "number" &&
        Number.isInteger(sesion.cooperativaId)))
  );
}

/**
 * Lee y valida la sesión de la pestaña, descartando datos dañados o incompatibles.
 *
 * @returns Estado de autenticación recuperado o una sesión vacía.
 */
function leerSesionGuardada(): EstadoAuth {
  if (typeof window === "undefined") {
    return sesionVacia;
  }

  const guardada = window.sessionStorage.getItem("sesion");

  if (guardada === null) {
    return sesionVacia;
  }

  let valor: unknown;

  try {
    valor = JSON.parse(guardada);
  } catch (error) {
    if (!(error instanceof SyntaxError)) {
      throw error;
    }

    window.sessionStorage.removeItem("sesion");
    return sesionVacia;
  }

  if (!esSesion(valor)) {
    window.sessionStorage.removeItem("sesion");
    return sesionVacia;
  }

  return {
    token: valor.token,
    rol: valor.rol,
    cooperativaId: valor.cooperativaId,
  };
}

const authSlice = createSlice({
  name: "auth",
  initialState: leerSesionGuardada(),
  reducers: {
    /**
     * Reemplaza el estado de autenticación por los datos de la sesión iniciada.
     *
     * @param _estado Estado previo, que se reemplaza.
     * @param accion Acción con los datos validados de la sesión.
     * @returns Nuevo estado de autenticación.
     */
    guardarSesion: (_estado, accion: PayloadAction<Sesion>) => ({
      token: accion.payload.token,
      rol: accion.payload.rol,
      cooperativaId: accion.payload.cooperativaId,
    }),
    /**
     * Elimina la sesión activa y restablece el estado vacío.
     *
     * @returns Estado de autenticación sin usuario.
     */
    cerrarSesion: () => sesionVacia,
  },
});

export const { guardarSesion, cerrarSesion } = authSlice.actions;
export const reducerAuth = authSlice.reducer;
export const validarSesion = esSesion;
