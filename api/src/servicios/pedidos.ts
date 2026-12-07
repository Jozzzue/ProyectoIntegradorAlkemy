import { pool } from "../bd";

export interface ItemPedidoNuevo {
  productoId: number;
  cantidad: number;
}

export interface DatosPedido {
  cooperativaId: number;
  items: ItemPedidoNuevo[];
}

export interface ItemPedidoCreado extends ItemPedidoNuevo {
  nombre: string;
  precioUnitario: number;
}

export interface PedidoCreado {
  id: number;
  cooperativaId: number;
  estado: "recibido";
  total: number;
  creadoEn: string;
  items: ItemPedidoCreado[];
  historial: { estado: "recibido"; fecha: string }[];
}

export class ErrorPedido extends Error {
  constructor(
    public readonly status: 400 | 404 | 409,
    message: string,
  ) {
    super(message);
    this.name = "ErrorPedido";
  }
}

interface FilaProductoPedido {
  id: number;
  cooperativa_id: number;
  nombre: string;
  precio: string;
  stock: number;
  activo: boolean;
}

interface FilaPedido {
  id: number;
  cooperativa_id: number;
  creado_en: Date | string;
}

interface FilaHistorial {
  fecha: Date | string;
}

const errorCooperativaNoEncontrada = "Cooperativa no encontrada o inactiva.";
const errorProductoNoEncontrado = "Producto no encontrado o dado de baja.";
const errorProductoDeOtraCooperativa =
  "Todos los productos deben pertenecer a la cooperativa indicada.";
const errorStockInsuficiente = "La cantidad solicitada supera el stock disponible.";

function convertirPrecioACentavos(precio: string): bigint {
  const partes = /^(\d+)(?:\.(\d{1,2}))?$/.exec(precio);
  if (!partes) {
    throw new Error("El precio almacenado no tiene formato decimal válido.");
  }

  const centavos = (partes[2] ?? "").padEnd(2, "0");
  return BigInt(partes[1]) * 100n + BigInt(centavos || "0");
}

function convertirCentavosANumero(centavos: bigint): number {
  return Number(centavos) / 100;
}

function convertirFechaAISO(fecha: Date | string): string {
  const fechaDate = fecha instanceof Date ? fecha : new Date(fecha);
  return fechaDate.toISOString();
}

function formatearCentavos(centavos: bigint): string {
  const unidades = centavos / 100n;
  const resto = (centavos % 100n).toString().padStart(2, "0");
  return `${unidades}.${resto}`;
}

/**
 * Crea el pedido, registra su historial y descuenta el stock en una única transacción.
 * Las filas de productos se bloquean por ID ascendente para serializar compras concurrentes.
 */
export async function crearPedido(
  compradorId: number,
  datos: DatosPedido,
): Promise<PedidoCreado> {
  const cliente = await pool.connect();
  let transaccionIniciada = false;

  try {
    await cliente.query("BEGIN");
    transaccionIniciada = true;

    const cooperativa = await cliente.query<{ activa: boolean }>(
      "SELECT activa FROM cooperativas WHERE id = $1",
      [datos.cooperativaId],
    );
    if (cooperativa.rows[0]?.activa !== true) {
      throw new ErrorPedido(404, errorCooperativaNoEncontrada);
    }

    const cantidadesPorProducto = new Map(
      datos.items.map((item) => [item.productoId, item.cantidad]),
    );
    const productoIdsOrdenados = [...cantidadesPorProducto.keys()].sort((a, b) => a - b);
    const productos = await cliente.query<FilaProductoPedido>(
      `SELECT id, cooperativa_id, nombre, precio, stock, activo
       FROM productos
       WHERE id = ANY($1::integer[])
       ORDER BY id
       FOR UPDATE`,
      [productoIdsOrdenados],
    );
    const productosPorId = new Map(productos.rows.map((producto) => [producto.id, producto]));

    if (productosPorId.size !== productoIdsOrdenados.length) {
      throw new ErrorPedido(404, errorProductoNoEncontrado);
    }
    if (productos.rows.some((producto) => !producto.activo)) {
      throw new ErrorPedido(404, errorProductoNoEncontrado);
    }
    if (productos.rows.some((producto) => producto.cooperativa_id !== datos.cooperativaId)) {
      throw new ErrorPedido(400, errorProductoDeOtraCooperativa);
    }

    for (const producto of productos.rows) {
      const cantidad = cantidadesPorProducto.get(producto.id);
      if (cantidad === undefined) {
        throw new Error("No se pudo asociar la cantidad solicitada al producto.");
      }
      if (cantidad > producto.stock) {
        throw new ErrorPedido(409, errorStockInsuficiente);
      }
    }

    const totalCentavos = productos.rows.reduce((total, producto) => {
      const cantidad = cantidadesPorProducto.get(producto.id);
      if (cantidad === undefined) {
        throw new Error("No se pudo asociar la cantidad solicitada al producto.");
      }
      return total + convertirPrecioACentavos(producto.precio) * BigInt(cantidad);
    }, 0n);
    const pedidoInsertado = await cliente.query<FilaPedido>(
      `INSERT INTO pedidos (comprador_id, cooperativa_id, total)
       VALUES ($1, $2, $3)
       RETURNING id, cooperativa_id, creado_en`,
      [compradorId, datos.cooperativaId, formatearCentavos(totalCentavos)],
    );
    const pedido = pedidoInsertado.rows[0];
    if (!pedido) {
      throw new Error("No se pudo recuperar el pedido creado.");
    }

    for (const productoId of productoIdsOrdenados) {
      const producto = productosPorId.get(productoId);
      const cantidad = cantidadesPorProducto.get(productoId);
      if (!producto || cantidad === undefined) {
        throw new Error("No se pudo recuperar un producto bloqueado.");
      }

      await cliente.query("UPDATE productos SET stock = stock - $2 WHERE id = $1", [
        productoId,
        cantidad,
      ]);
    }

    const items: ItemPedidoCreado[] = [];
    for (const item of datos.items) {
      const producto = productosPorId.get(item.productoId);
      if (!producto) {
        throw new Error("No se pudo recuperar un producto bloqueado.");
      }

      await cliente.query(
        `INSERT INTO pedido_items (pedido_id, producto_id, cantidad, precio_unitario)
         VALUES ($1, $2, $3, $4)`,
        [pedido.id, item.productoId, item.cantidad, producto.precio],
      );
      items.push({
        productoId: producto.id,
        nombre: producto.nombre,
        cantidad: item.cantidad,
        precioUnitario: convertirCentavosANumero(convertirPrecioACentavos(producto.precio)),
      });
    }

    const historialInsertado = await cliente.query<FilaHistorial>(
      `INSERT INTO pedido_historial (pedido_id, estado)
       VALUES ($1, 'recibido')
       RETURNING fecha`,
      [pedido.id],
    );
    const historial = historialInsertado.rows[0];
    if (!historial) {
      throw new Error("No se pudo recuperar el historial del pedido creado.");
    }

    await cliente.query("COMMIT");
    transaccionIniciada = false;

    return {
      id: pedido.id,
      cooperativaId: pedido.cooperativa_id,
      estado: "recibido",
      total: convertirCentavosANumero(totalCentavos),
      creadoEn: convertirFechaAISO(pedido.creado_en),
      items,
      historial: [{ estado: "recibido", fecha: convertirFechaAISO(historial.fecha) }],
    };
  } catch (error) {
    if (transaccionIniciada) {
      await cliente.query("ROLLBACK");
    }
    throw error;
  } finally {
    cliente.release();
  }
}
