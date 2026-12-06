import type { RequestHandler } from "express";
import {
  actualizarProducto as actualizarProductoServicio,
  crearProducto as crearProductoServicio,
  darDeBajaProducto as darDeBajaProductoServicio,
  listarProductos as listarProductosServicio,
  type CambiosProducto,
  type DatosProducto,
} from "../servicios/productos";

const camposProducto = new Set(["nombre", "precio", "stock"]);
const errorSolicitudInvalida = { error: "Solicitud inválida" };
const errorProductoNoEncontrado = {
  error: "Producto no encontrado o no disponible para esta cooperativa.",
};
const maximoEntero = 2147483647;

function esObjeto(valor: unknown): valor is Record<string, unknown> {
  return typeof valor === "object" && valor !== null && !Array.isArray(valor);
}

function tieneSoloCamposProducto(cuerpo: Record<string, unknown>): boolean {
  return Object.keys(cuerpo).every((campo) => camposProducto.has(campo));
}

function esNombreValido(valor: unknown): valor is string {
  if (typeof valor !== "string" || valor.trim() !== valor) {
    return false;
  }

  const longitud = [...valor].length;
  return longitud >= 1 && longitud <= 150;
}

function tieneHastaDosDecimales(valor: number): boolean {
  const [mantisa, exponenteTexto] = valor.toString().toLowerCase().split("e");
  const exponente = exponenteTexto === undefined ? 0 : Number(exponenteTexto);
  const parteDecimal = mantisa?.split(".")[1] ?? "";
  const decimales = parteDecimal.length - exponente;

  return decimales <= 2;
}

function esPrecioValido(valor: unknown): valor is number {
  return (
    typeof valor === "number" &&
    Number.isFinite(valor) &&
    valor > 0 &&
    valor <= 99999999.99 &&
    tieneHastaDosDecimales(valor)
  );
}

function esStockValido(valor: unknown): valor is number {
  return typeof valor === "number" && Number.isInteger(valor) && valor >= 0 && valor <= maximoEntero;
}

function validarDatosProducto(
  cuerpo: Record<string, unknown>,
  parcial: false,
): DatosProducto | null;
function validarDatosProducto(
  cuerpo: Record<string, unknown>,
  parcial: true,
): CambiosProducto | null;
function validarDatosProducto(
  cuerpo: Record<string, unknown>,
  parcial: boolean,
): DatosProducto | CambiosProducto | null {
  const campos = Object.keys(cuerpo);
  if (
    !tieneSoloCamposProducto(cuerpo) ||
    (parcial ? campos.length === 0 : campos.length !== camposProducto.size)
  ) {
    return null;
  }

  const cambios: CambiosProducto = {};

  if (Object.hasOwn(cuerpo, "nombre")) {
    if (!esNombreValido(cuerpo.nombre)) {
      return null;
    }
    cambios.nombre = cuerpo.nombre;
  } else if (!parcial) {
    return null;
  }

  if (Object.hasOwn(cuerpo, "precio")) {
    if (!esPrecioValido(cuerpo.precio)) {
      return null;
    }
    cambios.precio = cuerpo.precio;
  } else if (!parcial) {
    return null;
  }

  if (Object.hasOwn(cuerpo, "stock")) {
    if (!esStockValido(cuerpo.stock)) {
      return null;
    }
    cambios.stock = cuerpo.stock;
  } else if (!parcial) {
    return null;
  }

  if (parcial) {
    return cambios;
  }

  if (
    cambios.nombre === undefined ||
    cambios.precio === undefined ||
    cambios.stock === undefined
  ) {
    return null;
  }

  return {
    nombre: cambios.nombre,
    precio: cambios.precio,
    stock: cambios.stock,
  };
}

function obtenerIdProducto(valor: unknown): number | null {
  if (typeof valor !== "string" || !/^\d+$/.test(valor)) {
    return null;
  }

  const id = Number(valor);
  return Number.isInteger(id) && id >= 1 && id <= maximoEntero ? id : null;
}

function obtenerParametroEntero(valor: unknown, minimo: number, maximo?: number): number | null {
  if (typeof valor !== "string" || !/^\d+$/.test(valor)) {
    return null;
  }

  const numero = Number(valor);
  if (!Number.isInteger(numero) || numero < minimo || (maximo !== undefined && numero > maximo)) {
    return null;
  }

  return numero;
}

/**
 * Crea un producto para la cooperativa indicada por el token autenticado.
 */
export const crearProducto: RequestHandler = async (request, response) => {
  const cuerpo: unknown = request.body;
  const datos = esObjeto(cuerpo) ? validarDatosProducto(cuerpo, false) : null;

  if (!datos || !request.usuario || request.usuario.cooperativaId === null) {
    response.status(400).json(errorSolicitudInvalida);
    return;
  }

  const producto = await crearProductoServicio(request.usuario.cooperativaId, datos);
  response.status(201).json(producto);
};

/**
 * Actualiza campos validados de un producto activo de la cooperativa autenticada.
 */
export const actualizarProducto: RequestHandler = async (request, response) => {
  const id = obtenerIdProducto(request.params.id);
  const cuerpo: unknown = request.body;
  const cambios = esObjeto(cuerpo) ? validarDatosProducto(cuerpo, true) : null;

  if (id === null || !cambios) {
    response.status(400).json(errorSolicitudInvalida);
    return;
  }
  if (!request.usuario || request.usuario.cooperativaId === null) {
    response.status(401).json({ error: "No autenticado" });
    return;
  }

  const producto = await actualizarProductoServicio(id, request.usuario.cooperativaId, cambios);
  if (!producto) {
    response.status(404).json(errorProductoNoEncontrado);
    return;
  }

  response.status(200).json(producto);
};

/**
 * Da de baja lógicamente un producto activo de la cooperativa autenticada.
 */
export const darDeBajaProducto: RequestHandler = async (request, response) => {
  const id = obtenerIdProducto(request.params.id);
  if (id === null) {
    response.status(400).json(errorSolicitudInvalida);
    return;
  }
  if (!request.usuario || request.usuario.cooperativaId === null) {
    response.status(401).json({ error: "No autenticado" });
    return;
  }

  const eliminado = await darDeBajaProductoServicio(id, request.usuario.cooperativaId);
  if (!eliminado) {
    response.status(404).json(errorProductoNoEncontrado);
    return;
  }

  response.status(204).end();
};

/**
 * Lista el catálogo activo de cualquier cooperativa para una sesión autenticada.
 */
export const listarProductos: RequestHandler = async (request, response) => {
  const cooperativaId = obtenerParametroEntero(request.query.cooperativaId, 1, maximoEntero);
  const pagina =
    request.query.pagina === undefined ? 1 : obtenerParametroEntero(request.query.pagina, 1);

  if (cooperativaId === null || pagina === null) {
    response.status(400).json(errorSolicitudInvalida);
    return;
  }

  const productos = await listarProductosServicio(cooperativaId, pagina);
  response.status(200).json({ pagina, porPagina: 20, productos });
};
