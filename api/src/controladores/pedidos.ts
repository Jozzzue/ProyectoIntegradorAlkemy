import type { RequestHandler } from "express";
import {
  crearPedido as crearPedidoServicio,
  ErrorPedido,
  type DatosPedido,
  type ItemPedidoNuevo,
} from "../servicios/pedidos";

const camposPedido = new Set(["cooperativaId", "items"]);
const camposItemPedido = new Set(["productoId", "cantidad"]);
const errorSolicitudInvalida = { error: "Solicitud inválida" };
const maximoEntero = 2147483647;

function esObjeto(valor: unknown): valor is Record<string, unknown> {
  return typeof valor === "object" && valor !== null && !Array.isArray(valor);
}

function esEnteroPositivo(valor: unknown): valor is number {
  return (
    typeof valor === "number" &&
    Number.isInteger(valor) &&
    valor >= 1 &&
    valor <= maximoEntero
  );
}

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
 * Valida la forma del pedido y devuelve el resultado del servicio transaccional.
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
