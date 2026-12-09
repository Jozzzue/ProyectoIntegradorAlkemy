import { createAsyncThunk, createSlice, type PayloadAction } from "@reduxjs/toolkit";
import { solicitar } from "../api/cliente";
import { cerrarSesion, guardarSesion } from "./authSlice";

export type EstadoPedido = "recibido" | "preparado" | "entregado";
export type FiltroEstadoPedido = EstadoPedido | "todos";

export interface ItemPedido {
  productoId: number;
  nombre: string;
  cantidad: number;
  precioUnitario: number;
}

export interface Pedido {
  id: number;
  cooperativaId: number;
  estado: EstadoPedido;
  total: number;
  creadoEn: string;
  items: ItemPedido[];
  historial: { estado: EstadoPedido; fecha: string }[];
}

interface ListaPedidos {
  pagina: number;
  porPagina: number;
  pedidos: Pedido[];
}

interface ParametrosListado {
  pagina: number;
  estado: FiltroEstadoPedido;
}

interface CambioEstado {
  id: number;
  estado: "preparado" | "entregado";
}

export interface EstadoPedidos {
  pedidos: Pedido[];
  pagina: number;
  porPagina: number;
  estado: FiltroEstadoPedido;
  cargando: boolean;
  idsActualizando: number[];
  error: string | null;
  solicitudListadoId: string | null;
}

/**
 * Convierte un error de pedidos en un mensaje apto para la interfaz.
 *
 * @param error Error producido por la solicitud.
 * @returns Mensaje que puede mostrarse al usuario.
 */
const mensajeDeError = (error: unknown): string =>
  error instanceof Error
    ? error.message
    : "Ocurrió un error inesperado. Inténtalo nuevamente.";

/**
 * Solicita una página de pedidos con el filtro de estado seleccionado.
 *
 * @param parametros Número de página y estado por filtrar.
 * @returns Página de pedidos o rechazo con un mensaje de error.
 */
export const listarPedidos = createAsyncThunk<
  ListaPedidos,
  ParametrosListado,
  { rejectValue: string }
>("pedidos/listarPedidos", async ({ pagina, estado }, { rejectWithValue }) => {
  try {
    const parametros = new URLSearchParams({ pagina: String(pagina) });
    if (estado !== "todos") {
      parametros.set("estado", estado);
    }

    return await solicitar<ListaPedidos>(`/pedidos?${parametros.toString()}`);
  } catch (error) {
    return rejectWithValue(mensajeDeError(error));
  }
});

/**
 * Solicita a la API la siguiente transición permitida de un pedido.
 *
 * @param datos Identificador del pedido y estado de destino.
 * @returns Pedido actualizado o rechazo con un mensaje de error.
 */
export const cambiarEstadoPedido = createAsyncThunk<
  Pedido,
  CambioEstado,
  { rejectValue: string }
>("pedidos/cambiarEstadoPedido", async ({ id, estado }, { rejectWithValue }) => {
  try {
    return await solicitar<Pedido>(`/pedidos/${id}/estado`, {
      method: "PATCH",
      body: JSON.stringify({ estado }),
    });
  } catch (error) {
    return rejectWithValue(mensajeDeError(error));
  }
});

const estadoInicial: EstadoPedidos = {
  pedidos: [],
  pagina: 1,
  porPagina: 20,
  estado: "todos",
  cargando: false,
  idsActualizando: [],
  error: null,
  solicitudListadoId: null,
};

const pedidosSlice = createSlice({
  name: "pedidos",
  initialState: estadoInicial,
  reducers: {
    /**
     * Cambia el filtro de estado y reinicia el listado desde la primera página.
     *
     * @param estado Estado actual del listado.
     * @param accion Acción con el nuevo filtro de estado.
     * @returns Nada; limpia pedidos y error para la nueva consulta.
     */
    cambiarFiltroEstado: (estado, accion: PayloadAction<FiltroEstadoPedido>) => {
      estado.estado = accion.payload;
      estado.pagina = 1;
      estado.pedidos = [];
      estado.error = null;
    },
    /**
     * Cambia la página y descarta los pedidos de la página anterior.
     *
     * @param estado Estado actual del listado.
     * @param accion Acción con el número de página solicitado.
     * @returns Nada; actualiza la página y limpia pedidos y error.
     */
    cambiarPaginaPedidos: (estado, accion: PayloadAction<number>) => {
      estado.pagina = Math.max(1, accion.payload);
      estado.pedidos = [];
      estado.error = null;
    },
  },
  /**
   * Reinicia los datos ante cambios de sesión y procesa resultados de los thunks.
   *
   * @param constructor Constructor de reducers para sesión y operaciones de pedidos.
   * @returns Nada; registra los reducers correspondientes a cada acción.
   */
  extraReducers: (constructor) => {
    constructor
      .addCase(guardarSesion, () => estadoInicial)
      .addCase(cerrarSesion, () => estadoInicial)
      .addCase(listarPedidos.pending, (estado, accion) => {
        estado.cargando = true;
        estado.error = null;
        estado.solicitudListadoId = accion.meta.requestId;
      })
      .addCase(listarPedidos.fulfilled, (estado, accion) => {
        if (estado.solicitudListadoId !== accion.meta.requestId) {
          return;
        }

        estado.cargando = false;
        estado.solicitudListadoId = null;
        estado.pedidos = accion.payload.pedidos;
        estado.pagina = accion.payload.pagina;
        estado.porPagina = accion.payload.porPagina;
      })
      .addCase(listarPedidos.rejected, (estado, accion) => {
        if (estado.solicitudListadoId !== accion.meta.requestId) {
          return;
        }

        estado.cargando = false;
        estado.solicitudListadoId = null;
        estado.error =
          accion.payload ?? accion.error.message ?? "No se pudieron cargar los pedidos.";
      })
      .addCase(cambiarEstadoPedido.pending, (estado, accion) => {
        estado.idsActualizando.push(accion.meta.arg.id);
        estado.error = null;
      })
      .addCase(cambiarEstadoPedido.fulfilled, (estado, accion) => {
        estado.idsActualizando = estado.idsActualizando.filter(
          (id) => id !== accion.payload.id,
        );
        estado.pedidos = estado.pedidos.map((pedido) =>
          pedido.id === accion.payload.id ? accion.payload : pedido,
        );
      })
      .addCase(cambiarEstadoPedido.rejected, (estado, accion) => {
        estado.idsActualizando = estado.idsActualizando.filter(
          (id) => id !== accion.meta.arg.id,
        );
        estado.error =
          accion.payload ?? accion.error.message ?? "No se pudo actualizar el pedido.";
      });
  },
});

export const { cambiarFiltroEstado, cambiarPaginaPedidos } = pedidosSlice.actions;
export const reducerPedidos = pedidosSlice.reducer;
