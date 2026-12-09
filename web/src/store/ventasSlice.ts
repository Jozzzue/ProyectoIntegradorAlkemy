import { createAsyncThunk, createSlice } from "@reduxjs/toolkit";
import { solicitar } from "../api/cliente";
import { cerrarSesion, guardarSesion } from "./authSlice";

export interface Venta {
  mes: string;
  productoId: number;
  nombre: string;
  unidades: number;
  importe: number;
}

interface ListaVentas {
  ventas: Venta[];
}

export interface EstadoVentas {
  ventas: Venta[];
  cargando: boolean;
  error: string | null;
  solicitudId: string | null;
}

/**
 * Convierte un error de ventas en un mensaje apto para la interfaz.
 *
 * @param error Error producido por la solicitud.
 * @returns Mensaje que puede mostrarse al usuario.
 */
const mensajeDeError = (error: unknown): string =>
  error instanceof Error
    ? error.message
    : "No se pudieron cargar las ventas.";

/**
 * Solicita las ventas de la cooperativa autenticada.
 *
 * @param arg Argumento del thunk, que no requiere datos adicionales.
 * @returns Ventas agrupadas o rechazo con un mensaje de error.
 */
export const listarVentas = createAsyncThunk<
  ListaVentas,
  void,
  { rejectValue: string }
>("ventas/listarVentas", async (_, { rejectWithValue }) => {
  try {
    return await solicitar<ListaVentas>("/ventas");
  } catch (error) {
    return rejectWithValue(mensajeDeError(error));
  }
});

const estadoInicial: EstadoVentas = {
  ventas: [],
  cargando: false,
  error: null,
  solicitudId: null,
};

const ventasSlice = createSlice({
  name: "ventas",
  initialState: estadoInicial,
  reducers: {},
  /**
   * Reinicia los datos ante cambios de sesión y procesa el resultado del listado.
   *
   * @param constructor Constructor de reducers para sesión y listado de ventas.
   * @returns Nada; registra los reducers de las acciones del thunk.
   */
  extraReducers: (constructor) => {
    constructor
      .addCase(guardarSesion, () => estadoInicial)
      .addCase(cerrarSesion, () => estadoInicial)
      .addCase(listarVentas.pending, (estado, accion) => {
        estado.cargando = true;
        estado.error = null;
        estado.solicitudId = accion.meta.requestId;
      })
      .addCase(listarVentas.fulfilled, (estado, accion) => {
        if (estado.solicitudId !== accion.meta.requestId) {
          return;
        }

        estado.cargando = false;
        estado.solicitudId = null;
        estado.ventas = accion.payload.ventas;
      })
      .addCase(listarVentas.rejected, (estado, accion) => {
        if (estado.solicitudId !== accion.meta.requestId) {
          return;
        }

        estado.cargando = false;
        estado.solicitudId = null;
        estado.error =
          accion.payload ?? accion.error.message ?? "No se pudieron cargar las ventas.";
      });
  },
});

export const reducerVentas = ventasSlice.reducer;
