import { createAsyncThunk, createSlice, type PayloadAction } from "@reduxjs/toolkit";
import { solicitar } from "../api/cliente";

export interface Producto {
  id: number;
  nombre: string;
  precio: number;
  stock: number;
}

export interface ListaProductos {
  pagina: number;
  porPagina: number;
  productos: Producto[];
}

export interface CambiosProducto {
  nombre?: string;
  precio?: number;
  stock?: number;
}

export interface EstadoCatalogo {
  productos: Producto[];
  pagina: number;
  porPagina: number;
  cooperativaSeleccionadaId: number;
  cargando: boolean;
  guardando: boolean;
  error: string | null;
  solicitudListadoId: string | null;
}

interface ParametrosListado {
  cooperativaId: number;
  pagina: number;
}

interface DatosProductoNuevo {
  nombre: string;
  precio: number;
  stock: number;
}

interface DatosEdicionProducto {
  id: number;
  cambios: CambiosProducto;
}

const mensajeDeError = (error: unknown): string =>
  error instanceof Error
    ? error.message
    : "Ocurrió un error inesperado. Inténtalo nuevamente.";

export const listarProductos = createAsyncThunk<
  ListaProductos,
  ParametrosListado,
  { rejectValue: string }
>("catalogo/listarProductos", async ({ cooperativaId, pagina }, { rejectWithValue }) => {
  try {
    const parametros = new URLSearchParams({
      cooperativaId: String(cooperativaId),
      pagina: String(pagina),
    });
    return await solicitar<ListaProductos>(`/productos?${parametros.toString()}`);
  } catch (error) {
    return rejectWithValue(mensajeDeError(error));
  }
});

export const crearProducto = createAsyncThunk<
  Producto,
  DatosProductoNuevo,
  { rejectValue: string }
>("catalogo/crearProducto", async (producto, { rejectWithValue }) => {
  try {
    return await solicitar<Producto>("/productos", {
      method: "POST",
      body: JSON.stringify(producto),
    });
  } catch (error) {
    return rejectWithValue(mensajeDeError(error));
  }
});

export const editarProducto = createAsyncThunk<
  Producto,
  DatosEdicionProducto,
  { rejectValue: string }
>("catalogo/editarProducto", async ({ id, cambios }, { rejectWithValue }) => {
  try {
    return await solicitar<Producto>(`/productos/${id}`, {
      method: "PATCH",
      body: JSON.stringify(cambios),
    });
  } catch (error) {
    return rejectWithValue(mensajeDeError(error));
  }
});

export const eliminarProducto = createAsyncThunk<
  number,
  number,
  { rejectValue: string }
>("catalogo/eliminarProducto", async (id, { rejectWithValue }) => {
  try {
    await solicitar<void>(`/productos/${id}`, { method: "DELETE" });
    return id;
  } catch (error) {
    return rejectWithValue(mensajeDeError(error));
  }
});

const estadoInicial: EstadoCatalogo = {
  productos: [],
  pagina: 1,
  porPagina: 20,
  cooperativaSeleccionadaId: 1,
  cargando: false,
  guardando: false,
  error: null,
  solicitudListadoId: null,
};

const catalogoSlice = createSlice({
  name: "catalogo",
  initialState: estadoInicial,
  reducers: {
    seleccionarCooperativa: (estado, accion: PayloadAction<number>) => {
      estado.cooperativaSeleccionadaId = accion.payload;
      estado.pagina = 1;
      estado.productos = [];
      estado.error = null;
    },
    cambiarPagina: (estado, accion: PayloadAction<number>) => {
      estado.pagina = Math.max(1, accion.payload);
    },
  },
  extraReducers: (constructor) => {
    constructor
      .addCase(listarProductos.pending, (estado, accion) => {
        estado.cargando = true;
        estado.error = null;
        estado.solicitudListadoId = accion.meta.requestId;
      })
      .addCase(listarProductos.fulfilled, (estado, accion) => {
        if (estado.solicitudListadoId !== accion.meta.requestId) {
          return;
        }

        estado.cargando = false;
        estado.solicitudListadoId = null;
        estado.productos = accion.payload.productos;
        estado.pagina = accion.payload.pagina;
        estado.porPagina = accion.payload.porPagina;
      })
      .addCase(listarProductos.rejected, (estado, accion) => {
        if (estado.solicitudListadoId !== accion.meta.requestId) {
          return;
        }

        estado.cargando = false;
        estado.solicitudListadoId = null;
        estado.error =
          accion.payload ?? accion.error.message ?? "No se pudieron cargar los productos.";
      })
      .addCase(crearProducto.pending, (estado) => {
        estado.guardando = true;
        estado.error = null;
      })
      .addCase(crearProducto.fulfilled, (estado, accion) => {
        estado.guardando = false;
        estado.error = null;
        estado.productos = [accion.payload, ...estado.productos].slice(
          0,
          estado.porPagina,
        );
        estado.pagina = 1;
      })
      .addCase(crearProducto.rejected, (estado, accion) => {
        estado.guardando = false;
        estado.error =
          accion.payload ?? accion.error.message ?? "No se pudo crear el producto.";
      })
      .addCase(editarProducto.pending, (estado) => {
        estado.guardando = true;
        estado.error = null;
      })
      .addCase(editarProducto.fulfilled, (estado, accion) => {
        estado.guardando = false;
        estado.error = null;
        estado.productos = estado.productos.map((producto) =>
          producto.id === accion.payload.id ? accion.payload : producto,
        );
      })
      .addCase(editarProducto.rejected, (estado, accion) => {
        estado.guardando = false;
        estado.error =
          accion.payload ?? accion.error.message ?? "No se pudo editar el producto.";
      })
      .addCase(eliminarProducto.pending, (estado) => {
        estado.guardando = true;
        estado.error = null;
      })
      .addCase(eliminarProducto.fulfilled, (estado, accion) => {
        estado.guardando = false;
        estado.error = null;
        estado.productos = estado.productos.filter(
          (producto) => producto.id !== accion.payload,
        );
      })
      .addCase(eliminarProducto.rejected, (estado, accion) => {
        estado.guardando = false;
        estado.error =
          accion.payload ?? accion.error.message ?? "No se pudo dar de baja el producto.";
      });
  },
});

export const { cambiarPagina, seleccionarCooperativa } = catalogoSlice.actions;
export const reducerCatalogo = catalogoSlice.reducer;
