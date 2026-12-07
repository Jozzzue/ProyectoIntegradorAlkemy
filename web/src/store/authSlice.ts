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
    guardarSesion: (_estado, accion: PayloadAction<Sesion>) => ({
      token: accion.payload.token,
      rol: accion.payload.rol,
      cooperativaId: accion.payload.cooperativaId,
    }),
    cerrarSesion: () => sesionVacia,
  },
});

export const { guardarSesion, cerrarSesion } = authSlice.actions;
export const reducerAuth = authSlice.reducer;
export const validarSesion = esSesion;
