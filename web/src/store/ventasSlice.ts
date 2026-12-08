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

const mensajeDeError = (error: unknown): string =>
  error instanceof Error
    ? error.message
    : "No se pudieron cargar las ventas.";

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
