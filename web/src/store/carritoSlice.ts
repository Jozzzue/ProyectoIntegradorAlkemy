import { createAsyncThunk, createSlice, type PayloadAction } from "@reduxjs/toolkit";
import { ErrorSolicitud, solicitar } from "../api/cliente";
import type { RootState } from "../store";
import type { Producto } from "./catalogoSlice";

export interface ItemPedido {
  productoId: number;
  nombre: string;
  precio: number;
  stock: number;
  cantidad: number;
}

export interface PedidoConfirmado {
  id: number;
  cooperativaId: number;
  estado: "recibido" | "preparado" | "entregado";
  total: number;
  creadoEn: string;
  items: {
    productoId: number;
    nombre: string;
    cantidad: number;
    precioUnitario: number;
  }[];
  historial: {
    estado: "recibido" | "preparado" | "entregado";
    fecha: string;
  }[];
}

export interface EstadoCarrito {
  items: ItemPedido[];
  cooperativaId: number | null;
  estadoEnvio: "inactivo" | "enviando" | "completado" | "error";
  error: string | null;
  ultimoPedidoConfirmado: PedidoConfirmado | null;
}

interface ProductoParaAgregar {
  cooperativaId: number;
  producto: Producto;
}

const estadoInicial: EstadoCarrito = {
  items: [],
  cooperativaId: null,
  estadoEnvio: "inactivo",
  error: null,
  ultimoPedidoConfirmado: null,
};

/**
 * Traduce errores de confirmación a mensajes comprensibles para el comprador.
 *
 * @param error Error devuelto al confirmar el pedido.
 * @returns Mensaje que puede mostrarse en la interfaz.
 */
const mensajeDeError = (error: unknown): string => {
  if (error instanceof ErrorSolicitud && error.status === 409) {
    return "El stock disponible cambió. Ajustá las cantidades y volvé a confirmar el pedido.";
  }
  return error instanceof Error
    ? error.message
    : "No se pudo confirmar el pedido. Intentá nuevamente.";
};

/**
 * Envía el carrito actual a la API para crear el pedido.
 *
 * @param arg Argumento del thunk, que no requiere datos adicionales.
 * @returns Pedido creado o rechazo con un mensaje visible para el comprador.
 */
export const confirmarPedido = createAsyncThunk<
  PedidoConfirmado,
  void,
  { state: RootState; rejectValue: string }
>("carrito/confirmarPedido", async (_, { getState, rejectWithValue }) => {
  const { cooperativaId, items } = getState().carrito;
  if (cooperativaId === null || items.length === 0) {
    return rejectWithValue("Agregá productos antes de confirmar el pedido.");
  }

  try {
    return await solicitar<PedidoConfirmado>("/pedidos", {
      method: "POST",
      body: JSON.stringify({
        cooperativaId,
        items: items.map(({ productoId, cantidad }) => ({ productoId, cantidad })),
      }),
    });
  } catch (error) {
    return rejectWithValue(mensajeDeError(error));
  }
});

/**
 * Agrega o actualiza un producto, respetando el stock visible y una sola cooperativa.
 *
 * @param estado Estado del carrito que se modificará.
 * @param producto Datos de cooperativa y producto que se agregará.
 * @returns Nada; actualiza el estado del carrito en el lugar.
 */
function guardarProducto(
  estado: EstadoCarrito,
  { cooperativaId, producto }: ProductoParaAgregar,
) {
  if (producto.stock <= 0) {
    return;
  }

  const existente = estado.items.find((item) => item.productoId === producto.id);
  if (existente !== undefined) {
    existente.stock = producto.stock;
    existente.precio = producto.precio;
    existente.nombre = producto.nombre;
    existente.cantidad = Math.min(existente.cantidad + 1, producto.stock);
  } else {
    estado.items.push({
      productoId: producto.id,
      nombre: producto.nombre,
      precio: producto.precio,
      stock: producto.stock,
      cantidad: 1,
    });
  }
  estado.cooperativaId = cooperativaId;
  estado.estadoEnvio = "inactivo";
  estado.error = null;
}

const carritoSlice = createSlice({
  name: "carrito",
  initialState: estadoInicial,
  reducers: {
    /**
     * Agrega un producto si el carrito no está enviándose ni pertenece a otra cooperativa.
     *
     * @param estado Estado actual del carrito.
     * @param accion Acción con el producto y la cooperativa seleccionados.
     * @returns Nada; muta el estado del carrito.
     */
    agregarProducto: (estado, accion: PayloadAction<ProductoParaAgregar>) => {
      if (estado.estadoEnvio === "enviando") {
        return;
      }
      if (
        estado.cooperativaId !== null &&
        estado.cooperativaId !== accion.payload.cooperativaId
      ) {
        estado.error =
          "El carrito pertenece a otra cooperativa. Confirmá el cambio para reemplazarlo.";
        return;
      }
      guardarProducto(estado, accion.payload);
    },
    /**
     * Reemplaza el carrito por el producto seleccionado de otra cooperativa.
     *
     * @param estado Estado actual del carrito.
     * @param accion Acción con el nuevo producto y su cooperativa.
     * @returns Nada; muta el estado del carrito.
     */
    reemplazarCarritoYAgregar: (
      estado,
      accion: PayloadAction<ProductoParaAgregar>,
    ) => {
      if (estado.estadoEnvio === "enviando") {
        return;
      }
      estado.items = [];
      estado.cooperativaId = null;
      guardarProducto(estado, accion.payload);
    },
    /**
     * Incrementa la cantidad de un producto sin superar el stock disponible.
     *
     * @param estado Estado actual del carrito.
     * @param accion Acción cuyo payload identifica el producto.
     * @returns Nada; muta el estado si el incremento es válido.
     */
    incrementarCantidad: (estado, accion: PayloadAction<number>) => {
      if (estado.estadoEnvio === "enviando") {
        return;
      }
      const item = estado.items.find(
        (producto) => producto.productoId === accion.payload,
      );
      if (item !== undefined && item.cantidad < item.stock) {
        item.cantidad += 1;
        estado.error = null;
      }
    },
    /**
     * Reduce la cantidad sin permitir que sea menor que una unidad.
     *
     * @param estado Estado actual del carrito.
     * @param accion Acción cuyo payload identifica el producto.
     * @returns Nada; muta el estado si la reducción es válida.
     */
    decrementarCantidad: (estado, accion: PayloadAction<number>) => {
      if (estado.estadoEnvio === "enviando") {
        return;
      }
      const item = estado.items.find(
        (producto) => producto.productoId === accion.payload,
      );
      if (item !== undefined && item.cantidad > 1) {
        item.cantidad -= 1;
        estado.error = null;
      }
    },
    /**
     * Quita un producto y vacía la cooperativa del carrito si ya no quedan items.
     *
     * @param estado Estado actual del carrito.
     * @param accion Acción cuyo payload identifica el producto.
     * @returns Nada; muta el estado del carrito.
     */
    quitarProducto: (estado, accion: PayloadAction<number>) => {
      if (estado.estadoEnvio === "enviando") {
        return;
      }
      estado.items = estado.items.filter(
        (producto) => producto.productoId !== accion.payload,
      );
      if (estado.items.length === 0) {
        estado.cooperativaId = null;
      }
      estado.error = null;
    },
    /**
     * Limpia el mensaje de error del carrito.
     *
     * @param estado Estado actual del carrito.
     * @returns Nada; elimina el error del estado.
     */
    limpiarErrorCarrito: (estado) => {
      estado.error = null;
    },
  },
  /**
   * Mantiene el estado del carrito sincronizado con el resultado del envío.
   *
   * @param constructor Constructor de reducers para las acciones del thunk.
   * @returns Nada; registra los reducers de pendiente, éxito y error.
   */
  extraReducers: (constructor) => {
    constructor
      .addCase(confirmarPedido.pending, (estado) => {
        estado.estadoEnvio = "enviando";
        estado.error = null;
      })
      .addCase(confirmarPedido.fulfilled, (estado, accion) => {
        estado.items = [];
        estado.cooperativaId = null;
        estado.estadoEnvio = "completado";
        estado.error = null;
        estado.ultimoPedidoConfirmado = accion.payload;
      })
      .addCase(confirmarPedido.rejected, (estado, accion) => {
        estado.estadoEnvio = "error";
        estado.error =
          accion.payload ??
          accion.error.message ??
          "No se pudo confirmar el pedido. Intentá nuevamente.";
      });
  },
});

export const {
  agregarProducto,
  decrementarCantidad,
  incrementarCantidad,
  limpiarErrorCarrito,
  quitarProducto,
  reemplazarCarritoYAgregar,
} = carritoSlice.actions;
export const reducerCarrito = carritoSlice.reducer;
