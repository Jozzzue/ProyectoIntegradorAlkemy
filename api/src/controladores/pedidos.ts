import type { RequestHandler } from "express";
import {
  cambiarEstadoPedido as cambiarEstadoPedidoServicio,
  crearPedido as crearPedidoServicio,
  ErrorPedido,
  listarPedidos as listarPedidosServicio,
  type EstadoPedido,
  type DatosPedido,
  type FiltrosPedidos,
  type ItemPedidoNuevo,
} from "../servicios/pedidos";

const camposPedido = new Set(["cooperativaId", "items"]);
const camposItemPedido = new Set(["productoId", "cantidad"]);
const camposEstadoPedido = new Set(["estado"]);
const camposConsultaPedidos = new Set(["pagina", "estado"]);
const errorSolicitudInvalida = { error: "Solicitud inválida" };
const maximoEntero = 2147483647;
const pedidosPorPagina = 20;

/**
 * Comprueba que un valor sea un objeto JSON no nulo ni una lista.
 *
 * @param valor Valor recibido para validar.
 * @returns `true` si puede tratarse como un objeto de propiedades desconocidas.
 */
function esObjeto(valor: unknown): valor is Record<string, unknown> {
  return typeof valor === "object" && valor !== null && !Array.isArray(valor);
}

/**
 * Comprueba que el valor sea un entero positivo dentro del rango de PostgreSQL.
 *
 * @param valor Valor recibido para validar.
 * @returns `true` si es un identificador o cantidad válida.
 */
function esEnteroPositivo(valor: unknown): valor is number {
  return (
    typeof valor === "number" &&
    Number.isInteger(valor) &&
    valor >= 1 &&
    valor <= maximoEntero
  );
}

/**
 * Valida los campos y valores de un item solicitado en un pedido.
 *
 * @param valor Valor JSON que representa el item.
 * @returns Item normalizado o `null` si tiene campos o valores inválidos.
 */
function validarItemPedido(valor: unknown): ItemPedidoNuevo | null {
  if (!esObjeto(valor) || !Object.keys(valor).every((campo) => camposItemPedido.has(campo))) {
    return null;
  }
  if (
    Object.keys(valor).length !== camposItemPedido.size ||
    !esEnteroPositivo(valor.productoId) ||
    !esEnteroPositivo(valor.cantidad)
  ) {
    return null;
  }

  return { productoId: valor.productoId, cantidad: valor.cantidad };
}

/**
 * Valida el cuerpo de creación del pedido, incluidos items únicos y cantidades positivas.
 *
 * @param cuerpo Cuerpo JSON recibido por la ruta.
 * @returns Datos de pedido normalizados o `null` si la solicitud no es válida.
 */
function validarDatosPedido(cuerpo: unknown): DatosPedido | null {
  if (
    !esObjeto(cuerpo) ||
    !Object.keys(cuerpo).every((campo) => camposPedido.has(campo)) ||
    Object.keys(cuerpo).length !== camposPedido.size ||
    !esEnteroPositivo(cuerpo.cooperativaId) ||
    !Array.isArray(cuerpo.items) ||
    cuerpo.items.length === 0
  ) {
    return null;
  }

  const itemsSolicitados: unknown[] = cuerpo.items;
  const items: ItemPedidoNuevo[] = [];
  const productoIds = new Set<number>();
  for (const valor of itemsSolicitados) {
    const item = validarItemPedido(valor);
    if (!item || productoIds.has(item.productoId)) {
      return null;
    }
    productoIds.add(item.productoId);
    items.push(item);
  }

  return { cooperativaId: cuerpo.cooperativaId, items };
}

/**
 * Valida que el cuerpo solicite una de las transiciones de estado admitidas.
 *
 * @param cuerpo Cuerpo JSON recibido por la ruta de cambio de estado.
 * @returns Nuevo estado permitido o `null` si el cuerpo es inválido.
 */
function validarCambioEstado(cuerpo: unknown): "preparado" | "entregado" | null {
  if (
    !esObjeto(cuerpo) ||
    Object.keys(cuerpo).length !== camposEstadoPedido.size ||
    !Object.keys(cuerpo).every((campo) => camposEstadoPedido.has(campo)) ||
    (cuerpo.estado !== "preparado" && cuerpo.estado !== "entregado")
  ) {
    return null;
  }
  return cuerpo.estado;
}

/**
 * Valida un identificador de pedido expresado en la ruta.
 *
 * @param valor Segmento de ruta recibido como texto.
 * @returns Identificador entero positivo o `null` si no es válido.
 */
function validarIdPedido(valor: unknown): number | null {
  if (typeof valor !== "string" || !/^[1-9]\d*$/.test(valor)) {
    return null;
  }
  const id = Number(valor);
  return Number.isInteger(id) && id <= maximoEntero ? id : null;
}

/**
 * Valida filtros de listado, limitando parámetros y normalizando sus valores.
 *
 * @param consulta Parámetros de consulta recibidos por la ruta.
 * @returns Filtros normalizados o `null` si algún parámetro no es válido.
 */
function validarFiltrosPedidos(consulta: unknown): FiltrosPedidos | null {
  if (
    !esObjeto(consulta) ||
    !Object.keys(consulta).every((parametro) => camposConsultaPedidos.has(parametro))
  ) {
    return null;
  }

  let pagina = 1;
  if (consulta.pagina !== undefined) {
    if (typeof consulta.pagina !== "string" || !/^\d+$/.test(consulta.pagina)) {
      return null;
    }
    pagina = Number(consulta.pagina);
    if (
      !Number.isSafeInteger(pagina) ||
      pagina < 1 ||
      !Number.isSafeInteger((pagina - 1) * pedidosPorPagina)
    ) {
      return null;
    }
  }

  if (consulta.estado === undefined) {
    return { pagina };
  }
  if (
    typeof consulta.estado !== "string" ||
    (consulta.estado !== "recibido" &&
      consulta.estado !== "preparado" &&
      consulta.estado !== "entregado")
  ) {
    return null;
  }

  const estado: EstadoPedido = consulta.estado;
  return { pagina, estado };
}

/**
 * Valida la forma del pedido y devuelve el resultado del servicio transaccional.
 *
 * @param request Solicitud con el cuerpo del nuevo pedido y el usuario autenticado.
 * @param response Respuesta HTTP donde se envía el pedido o el error de validación.
 * @returns Promesa que se resuelve cuando finaliza la respuesta.
 */
export const crearPedido: RequestHandler = async (request, response) => {
  const cuerpo: unknown = request.body;
  const datos = validarDatosPedido(cuerpo);
  if (!datos) {
    response.status(400).json(errorSolicitudInvalida);
    return;
  }

  if (!request.usuario) {
    response.status(401).json({ error: "No autenticado" });
    return;
  }

  try {
    const pedido = await crearPedidoServicio(request.usuario.id, datos);
    response.status(201).json(pedido);
  } catch (error) {
    if (error instanceof ErrorPedido) {
      response.status(error.status).json({ error: error.message });
      return;
    }
    throw error;
  }
};

/**
 * Valida el identificador y el nuevo estado antes de ejecutar el cambio transaccional.
 *
 * @param request Solicitud con el identificador, estado y usuario autenticado.
 * @param response Respuesta HTTP donde se envía el pedido o el error.
 * @returns Promesa que se resuelve cuando finaliza la respuesta.
 */
export const cambiarEstadoPedido: RequestHandler = async (request, response) => {
  const pedidoId = validarIdPedido(request.params.id);
  const nuevoEstado = validarCambioEstado(request.body);
  if (pedidoId === null || nuevoEstado === null) {
    response.status(400).json(errorSolicitudInvalida);
    return;
  }

  if (!request.usuario) {
    response.status(401).json({ error: "No autenticado" });
    return;
  }
  const cooperativaId = request.usuario.cooperativaId;
  if (cooperativaId === null) {
    response.status(403).json({ error: "Acceso prohibido" });
    return;
  }

  try {
    const pedido = await cambiarEstadoPedidoServicio(
      pedidoId,
      cooperativaId,
      nuevoEstado,
    );
    response.status(200).json(pedido);
  } catch (error) {
    if (error instanceof ErrorPedido) {
      response.status(error.status).json({ error: error.message });
      return;
    }
    throw error;
  }
};

/**
 * Valida la paginación y el filtro, y devuelve los pedidos visibles para la sesión.
 *
 * @param request Solicitud con filtros de consulta y usuario autenticado.
 * @param response Respuesta HTTP donde se envía la página de pedidos o el error.
 * @returns Promesa que se resuelve cuando finaliza la respuesta.
 */
export const listarPedidos: RequestHandler = async (request, response) => {
  const filtros = validarFiltrosPedidos(request.query);
  if (!filtros) {
    response.status(400).json(errorSolicitudInvalida);
    return;
  }

  if (!request.usuario) {
    response.status(401).json({ error: "No autenticado" });
    return;
  }

  const pedidos = await listarPedidosServicio(request.usuario, filtros);
  response.status(200).json(pedidos);
};
