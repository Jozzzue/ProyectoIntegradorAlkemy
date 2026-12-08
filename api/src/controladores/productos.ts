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
 * Comprueba que el cuerpo solo contenga campos editables de producto.
 *
 * @param cuerpo Cuerpo JSON convertido a objeto.
 * @returns `true` si todas sus claves son campos admitidos.
 */
function tieneSoloCamposProducto(cuerpo: Record<string, unknown>): boolean {
  return Object.keys(cuerpo).every((campo) => camposProducto.has(campo));
}

/**
 * Valida que el nombre no esté vacío ni tenga espacios exteriores.
 *
 * @param valor Valor recibido para el nombre.
 * @returns `true` si es una cadena de entre uno y 150 caracteres válidos.
 */
function esNombreValido(valor: unknown): valor is string {
  if (typeof valor !== "string" || valor.trim() !== valor) {
    return false;
  }

  const longitud = [...valor].length;
  return longitud >= 1 && longitud <= 150;
}

/**
 * Comprueba que un número decimal tenga como máximo dos posiciones fraccionarias.
 *
 * @param valor Precio numérico que se validará.
 * @returns `true` si su precisión decimal no supera dos posiciones.
 */
function tieneHastaDosDecimales(valor: number): boolean {
  const [mantisa, exponenteTexto] = valor.toString().toLowerCase().split("e");
  const exponente = exponenteTexto === undefined ? 0 : Number(exponenteTexto);
  const parteDecimal = mantisa?.split(".")[1] ?? "";
  const decimales = parteDecimal.length - exponente;

  return decimales <= 2;
}

/**
 * Valida el rango y la precisión permitidos para un precio.
 *
 * @param valor Valor recibido para el precio.
 * @returns `true` si es un precio finito, positivo y válido.
 */
function esPrecioValido(valor: unknown): valor is number {
  return (
    typeof valor === "number" &&
    Number.isFinite(valor) &&
    valor > 0 &&
    valor <= 99999999.99 &&
    tieneHastaDosDecimales(valor)
  );
}

/**
 * Valida que el stock sea un entero no negativo dentro del rango admitido.
 *
 * @param valor Valor recibido para el stock.
 * @returns `true` si es una cantidad de stock válida.
 */
function esStockValido(valor: unknown): valor is number {
  return typeof valor === "number" && Number.isInteger(valor) && valor >= 0 && valor <= maximoEntero;
}

/**
 * Valida todos los campos de creación o los campos presentes en una actualización parcial.
 *
 * @param cuerpo Objeto JSON con campos candidatos de producto.
 * @param parcial Indica si se permite omitir campos no modificados.
 * @returns Datos completos o cambios normalizados; `null` si la entrada es inválida.
 */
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

/**
 * Valida el identificador de producto recibido en una ruta.
 *
 * @param valor Segmento de ruta recibido como texto.
 * @returns Identificador entero positivo o `null` si está fuera de rango.
 */
function obtenerIdProducto(valor: unknown): number | null {
  if (typeof valor !== "string" || !/^\d+$/.test(valor)) {
    return null;
  }

  const id = Number(valor);
  return Number.isInteger(id) && id >= 1 && id <= maximoEntero ? id : null;
}

/**
 * Convierte un parámetro de consulta decimal en entero dentro del rango indicado.
 *
 * @param valor Valor de consulta recibido como texto.
 * @param minimo Límite inferior admitido.
 * @param maximo Límite superior opcional.
 * @returns Entero validado o `null` si el texto o su rango son inválidos.
 */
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
 *
 * @param request Solicitud con los datos del producto y la sesión autenticada.
 * @param response Respuesta HTTP donde se envía el producto creado o un error.
 * @returns Promesa que se resuelve cuando finaliza la respuesta.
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
 *
 * @param request Solicitud con el identificador, cambios y sesión autenticada.
 * @param response Respuesta HTTP donde se envía el producto actualizado o un error.
 * @returns Promesa que se resuelve cuando finaliza la respuesta.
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
 *
 * @param request Solicitud con el identificador y sesión autenticada.
 * @param response Respuesta HTTP 204 o mensaje de error.
 * @returns Promesa que se resuelve cuando finaliza la respuesta.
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
 *
 * @param request Solicitud con la cooperativa y página consultadas.
 * @param response Respuesta HTTP con la página de productos o un error de validación.
 * @returns Promesa que se resuelve cuando finaliza la respuesta.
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
