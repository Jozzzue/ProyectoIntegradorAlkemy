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

/**
 * Convierte un error del catálogo en un mensaje apto para la interfaz.
 *
 * @param error Error producido por la solicitud.
 * @returns Mensaje que puede mostrarse al usuario.
 */
const mensajeDeError = (error: unknown): string =>
  error instanceof Error
    ? error.message
    : "Ocurrió un error inesperado. Inténtalo nuevamente.";

/**
 * Solicita una página del catálogo de una cooperativa.
 *
 * @param parametros Identificador de cooperativa y número de página.
 * @returns Página de productos o rechazo con un mensaje de error.
 */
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

/**
 * Crea un producto para la cooperativa autenticada.
 *
 * @param producto Nombre, precio y stock inicial del producto.
 * @returns Producto creado o rechazo con un mensaje de error.
 */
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

/**
 * Envía cambios parciales para actualizar un producto existente.
 *
 * @param datos Identificador del producto y campos que se modificarán.
 * @returns Producto actualizado o rechazo con un mensaje de error.
 */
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

/**
 * Solicita la baja lógica de un producto.
 *
 * @param id Identificador del producto que se dará de baja.
 * @returns Identificador eliminado o rechazo con un mensaje de error.
 */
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
    /**
     * Cambia la cooperativa seleccionada y reinicia el catálogo paginado.
     *
     * @param estado Estado actual del catálogo.
     * @param accion Acción con el identificador de cooperativa seleccionado.
     * @returns Nada; restablece la página y limpia productos y errores.
     */
    seleccionarCooperativa: (estado, accion: PayloadAction<number>) => {
      estado.cooperativaSeleccionadaId = accion.payload;
      estado.pagina = 1;
      estado.productos = [];
      estado.error = null;
    },
    /**
     * Actualiza la página seleccionada y evita valores menores que uno.
     *
     * @param estado Estado actual del catálogo.
     * @param accion Acción con el número de página solicitado.
     * @returns Nada; actualiza la página del catálogo.
     */
    cambiarPagina: (estado, accion: PayloadAction<number>) => {
      estado.pagina = Math.max(1, accion.payload);
    },
  },
  /**
   * Registra los estados de carga y resultado de las operaciones del catálogo.
   *
   * @param constructor Constructor de reducers para los thunks del catálogo.
   * @returns Nada; agrega los reducers de cada operación asíncrona.
   */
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
