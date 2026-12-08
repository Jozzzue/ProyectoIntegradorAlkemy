import { pool } from "../bd";
import type { UsuarioAutenticado } from "../types";

export type EstadoPedido = "recibido" | "preparado" | "entregado";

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

export interface HistorialPedido {
  estado: EstadoPedido;
  fecha: string;
}

export interface Pedido {
  id: number;
  cooperativaId: number;
  estado: EstadoPedido;
  total: number;
  creadoEn: string;
  items: ItemPedidoCreado[];
  historial: HistorialPedido[];
}

export interface PedidoCreado extends Pedido {
  estado: "recibido";
  historial: { estado: "recibido"; fecha: string }[];
}

export interface FiltrosPedidos {
  pagina: number;
  estado?: EstadoPedido;
}

export interface ListaPedidos {
  pagina: number;
  porPagina: 20;
  pedidos: Pedido[];
}

export class ErrorPedido extends Error {
  /**
   * Crea un error de dominio con el estado HTTP que debe responder la API.
   *
   * @param status Código HTTP asociado al error del pedido.
   * @param message Mensaje de error que se devuelve al cliente.
   * @returns Instancia de error identificable como `ErrorPedido`.
   */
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

interface FilaPedidoListado extends FilaPedido {
  estado: EstadoPedido;
  total: string;
}

interface FilaItemPedido {
  pedido_id: number;
  producto_id: number;
  nombre: string;
  cantidad: number;
  precio_unitario: string;
}

interface FilaHistorial {
  pedido_id: number;
  estado: EstadoPedido;
  fecha: Date | string;
}

interface FilaFecha {
  fecha: Date | string;
}

const errorCooperativaNoEncontrada = "Cooperativa no encontrada o inactiva.";
const errorProductoNoEncontrado = "Producto no encontrado o dado de baja.";
const errorProductoDeOtraCooperativa =
  "Todos los productos deben pertenecer a la cooperativa indicada.";
const errorStockInsuficiente = "La cantidad solicitada supera el stock disponible.";
const errorPedidoNoEncontrado = "Pedido no encontrado";
const errorTransicionPedidoInvalida =
  "No se permite saltar o retroceder estados del pedido.";

/**
 * Convierte un importe decimal de PostgreSQL a centavos enteros.
 *
 * @param precio Importe decimal con hasta dos posiciones fraccionarias.
 * @returns Importe exacto representado en centavos.
 * @throws Error si el valor almacenado no tiene formato decimal válido.
 */
function convertirPrecioACentavos(precio: string): bigint {
  const partes = /^(\d+)(?:\.(\d{1,2}))?$/.exec(precio);
  if (!partes) {
    throw new Error("El precio almacenado no tiene formato decimal válido.");
  }

  const centavos = (partes[2] ?? "").padEnd(2, "0");
  return BigInt(partes[1]) * 100n + BigInt(centavos || "0");
}

/**
 * Convierte centavos enteros al número usado en las respuestas de la API.
 *
 * @param centavos Importe expresado en centavos.
 * @returns Importe expresado en unidades monetarias.
 */
function convertirCentavosANumero(centavos: bigint): number {
  return Number(centavos) / 100;
}

/**
 * Normaliza una fecha de PostgreSQL al formato ISO 8601.
 *
 * @param fecha Fecha devuelta por la base de datos.
 * @returns Fecha y hora en formato ISO 8601.
 */
function convertirFechaAISO(fecha: Date | string): string {
  const fechaDate = fecha instanceof Date ? fecha : new Date(fecha);
  return fechaDate.toISOString();
}

/**
 * Formatea centavos como decimal para persistirlos sin errores de punto flotante.
 *
 * @param centavos Importe expresado en centavos.
 * @returns Texto decimal con exactamente dos posiciones fraccionarias.
 */
function formatearCentavos(centavos: bigint): string {
  const unidades = centavos / 100n;
  const resto = (centavos % 100n).toString().padStart(2, "0");
  return `${unidades}.${resto}`;
}

/**
 * Ensambla pedidos con sus items e historial consultados por lote.
 *
 * @param filas Filas principales de los pedidos.
 * @param filasItems Filas de items asociadas a los pedidos.
 * @param filasHistorial Filas del historial asociadas a los pedidos.
 * @returns Pedidos completos en el formato de la API.
 */
function construirPedidos(
  filas: FilaPedidoListado[],
  filasItems: FilaItemPedido[],
  filasHistorial: FilaHistorial[],
): Pedido[] {
  const itemsPorPedido = new Map<number, ItemPedidoCreado[]>();
  const historialPorPedido = new Map<number, HistorialPedido[]>();

  for (const fila of filasItems) {
    const items = itemsPorPedido.get(fila.pedido_id) ?? [];
    items.push({
      productoId: fila.producto_id,
      nombre: fila.nombre,
      cantidad: fila.cantidad,
      precioUnitario: convertirCentavosANumero(convertirPrecioACentavos(fila.precio_unitario)),
    });
    itemsPorPedido.set(fila.pedido_id, items);
  }

  for (const fila of filasHistorial) {
    const historial = historialPorPedido.get(fila.pedido_id) ?? [];
    historial.push({ estado: fila.estado, fecha: convertirFechaAISO(fila.fecha) });
    historialPorPedido.set(fila.pedido_id, historial);
  }

  return filas.map((fila) => ({
    id: fila.id,
    cooperativaId: fila.cooperativa_id,
    estado: fila.estado,
    total: convertirCentavosANumero(convertirPrecioACentavos(fila.total)),
    creadoEn: convertirFechaAISO(fila.creado_en),
    items: itemsPorPedido.get(fila.id) ?? [],
    historial: historialPorPedido.get(fila.id) ?? [],
  }));
}

/**
 * Consulta items e historial para una página de pedidos y los combina.
 *
 * @param consulta Cliente o pool capaz de ejecutar consultas parametrizadas.
 * @param filas Filas principales de los pedidos que se completarán.
 * @returns Pedidos completos; devuelve una lista vacía si no hay filas.
 */
async function consultarDetallesPedidos(
  consulta: Pick<import("pg").PoolClient, "query">,
  filas: FilaPedidoListado[],
): Promise<Pedido[]> {
  if (filas.length === 0) {
    return [];
  }

  const ids = filas.map((fila) => fila.id);
  const [resultadoItems, resultadoHistorial] = await Promise.all([
    consulta.query<FilaItemPedido>(
      `SELECT pi.pedido_id, pi.producto_id, p.nombre, pi.cantidad, pi.precio_unitario
       FROM pedido_items pi
       JOIN productos p ON p.id = pi.producto_id
       WHERE pi.pedido_id = ANY($1::integer[])
       ORDER BY pi.pedido_id, pi.id`,
      [ids],
    ),
    consulta.query<FilaHistorial>(
      `SELECT pedido_id, estado, fecha
       FROM pedido_historial
       WHERE pedido_id = ANY($1::integer[])
       ORDER BY pedido_id, fecha, id`,
      [ids],
    ),
  ]);

  return construirPedidos(filas, resultadoItems.rows, resultadoHistorial.rows);
}

/**
 * Crea el pedido, registra su historial y descuenta el stock en una única transacción.
 * Las filas de productos se bloquean por ID ascendente para serializar compras concurrentes.
 *
 * @param compradorId Identificador del comprador autenticado.
 * @param datos Cooperativa y productos solicitados.
 * @returns Pedido creado con estado inicial e historial.
 * @throws ErrorPedido si la cooperativa o los productos no están disponibles o falta stock.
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
      if (cantidad > producto.stock) {
        throw new ErrorPedido(409, errorStockInsuficiente);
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

    const historialInsertado = await cliente.query<FilaFecha>(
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

/**
 * Cambia el estado de un pedido de la cooperativa y registra el historial en una transacción.
 *
 * @param pedidoId Identificador del pedido que se actualizará.
 * @param cooperativaId Identificador de la cooperativa propietaria.
 * @param nuevoEstado Siguiente estado permitido del pedido.
 * @returns Pedido actualizado con items e historial.
 * @throws ErrorPedido si el pedido no existe o la transición no está permitida.
 */
export async function cambiarEstadoPedido(
  pedidoId: number,
  cooperativaId: number,
  nuevoEstado: "preparado" | "entregado",
): Promise<Pedido> {
  const cliente = await pool.connect();
  let transaccionIniciada = false;

  try {
    await cliente.query("BEGIN");
    transaccionIniciada = true;

    const resultadoPedido = await cliente.query<FilaPedidoListado>(
      `SELECT id, cooperativa_id, estado, total, creado_en
       FROM pedidos
       WHERE id = $1 AND cooperativa_id = $2
       FOR UPDATE`,
      [pedidoId, cooperativaId],
    );
    const pedido = resultadoPedido.rows[0];
    if (!pedido) {
      throw new ErrorPedido(404, errorPedidoNoEncontrado);
    }

    if (
      (pedido.estado !== "recibido" || nuevoEstado !== "preparado") &&
      (pedido.estado !== "preparado" || nuevoEstado !== "entregado")
    ) {
      throw new ErrorPedido(409, errorTransicionPedidoInvalida);
    }

    await cliente.query("UPDATE pedidos SET estado = $2 WHERE id = $1", [pedidoId, nuevoEstado]);
    await cliente.query(
      "INSERT INTO pedido_historial (pedido_id, estado) VALUES ($1, $2)",
      [pedidoId, nuevoEstado],
    );

    const pedidoActualizado: FilaPedidoListado = { ...pedido, estado: nuevoEstado };
    const pedidos = await consultarDetallesPedidos(cliente, [pedidoActualizado]);
    const pedidoRespuesta = pedidos[0];
    if (!pedidoRespuesta) {
      throw new Error("No se pudo recuperar el pedido actualizado.");
    }

    await cliente.query("COMMIT");
    transaccionIniciada = false;
    return pedidoRespuesta;
  } catch (error) {
    if (transaccionIniciada) {
      await cliente.query("ROLLBACK");
    }
    throw error;
  } finally {
    cliente.release();
  }
}

/**
 * Lista pedidos visibles para el usuario autenticado, con filtros y paginación.
 *
 * @param usuario Usuario autenticado cuyo rol determina el alcance de la consulta.
 * @param filtros Número de página y filtro de estado opcional.
 * @returns Página de pedidos visibles para el usuario.
 */
export async function listarPedidos(
  usuario: UsuarioAutenticado,
  filtros: FiltrosPedidos,
): Promise<ListaPedidos> {
  const columnaPropietario = usuario.rol === "cooperativa" ? "cooperativa_id" : "comprador_id";
  const idPropietario = usuario.rol === "cooperativa" ? usuario.cooperativaId : usuario.id;
  if (idPropietario === null) {
    throw new Error("La sesión de cooperativa no tiene un identificador asociado.");
  }

  const valores: (number | EstadoPedido)[] = [idPropietario];
  let condicionEstado = "";
  if (filtros.estado !== undefined) {
    valores.push(filtros.estado);
    condicionEstado = " AND estado = $2";
  }

  const limiteParametro = valores.length + 1;
  const desplazamientoParametro = valores.length + 2;
  valores.push(20, (filtros.pagina - 1) * 20);
  const resultadoPedidos = await pool.query<FilaPedidoListado>(
    `SELECT id, cooperativa_id, estado, total, creado_en
     FROM pedidos
     WHERE ${columnaPropietario} = $1${condicionEstado}
     ORDER BY id
     LIMIT $${limiteParametro} OFFSET $${desplazamientoParametro}`,
    valores,
  );
  const pedidos = await consultarDetallesPedidos(pool, resultadoPedidos.rows);

  return { pagina: filtros.pagina, porPagina: 20, pedidos };
}
