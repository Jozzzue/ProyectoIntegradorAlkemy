import { pool } from "../bd";

export interface Producto {
  id: number;
  nombre: string;
  precio: number;
  stock: number;
}

export interface DatosProducto {
  nombre: string;
  precio: number;
  stock: number;
}

export interface CambiosProducto {
  nombre?: string;
  precio?: number;
  stock?: number;
}

interface FilaProducto {
  id: number;
  nombre: string;
  precio: string | number;
  stock: number;
}

const productosPorPagina = 20;

/**
 * Convierte una fila de PostgreSQL al formato público de producto.
 *
 * @param fila Fila devuelta por la consulta de productos.
 * @returns Producto con precio numérico.
 */
function convertirFila(fila: FilaProducto): Producto {
  return {
    id: fila.id,
    nombre: fila.nombre,
    precio: Number(fila.precio),
    stock: fila.stock,
  };
}

/**
 * Inserta un producto asociado a la cooperativa autenticada.
 *
 * @param cooperativaId Identificador de la cooperativa propietaria.
 * @param datos Nombre, precio y stock inicial del producto.
 * @returns Producto creado con el identificador asignado por la base.
 */
export async function crearProducto(cooperativaId: number, datos: DatosProducto): Promise<Producto> {
  const resultado = await pool.query<FilaProducto>(
    `INSERT INTO productos (cooperativa_id, nombre, precio, stock)
     VALUES ($1, $2, $3, $4)
     RETURNING id, nombre, precio, stock`,
    [cooperativaId, datos.nombre, datos.precio, datos.stock],
  );
  const fila = resultado.rows[0];

  if (!fila) {
    throw new Error("No se pudo recuperar el producto creado.");
  }

  return convertirFila(fila);
}

/**
 * Actualiza solo un producto activo perteneciente a la cooperativa indicada.
 *
 * @param id Identificador del producto que se actualizará.
 * @param cooperativaId Identificador de su cooperativa propietaria.
 * @param cambios Campos validados que deben modificarse.
 * @returns Producto actualizado o `null` si no existe, está inactivo o no pertenece a la cooperativa.
 */
export async function actualizarProducto(
  id: number,
  cooperativaId: number,
  cambios: CambiosProducto,
): Promise<Producto | null> {
  const valores: (number | string)[] = [id, cooperativaId];
  const asignaciones: string[] = [];

  if (cambios.nombre !== undefined) {
    valores.push(cambios.nombre);
    asignaciones.push(`nombre = $${valores.length}`);
  }
  if (cambios.precio !== undefined) {
    valores.push(cambios.precio);
    asignaciones.push(`precio = $${valores.length}`);
  }
  if (cambios.stock !== undefined) {
    valores.push(cambios.stock);
    asignaciones.push(`stock = $${valores.length}`);
  }

  const resultado = await pool.query<FilaProducto>(
    `UPDATE productos
     SET ${asignaciones.join(", ")}
     WHERE id = $1 AND cooperativa_id = $2 AND activo = true
     RETURNING id, nombre, precio, stock`,
    valores,
  );
  if (resultado.rowCount !== 1) {
    return null;
  }

  const fila = resultado.rows[0];

  if (!fila) {
    throw new Error("No se pudo recuperar el producto actualizado.");
  }

  return convertirFila(fila);
}

/**
 * Da de baja lógicamente un producto activo de la cooperativa indicada.
 *
 * @param id Identificador del producto que se dará de baja.
 * @param cooperativaId Identificador de su cooperativa propietaria.
 * @returns `true` si se dio de baja un producto; de lo contrario, `false`.
 */
export async function darDeBajaProducto(id: number, cooperativaId: number): Promise<boolean> {
  const resultado = await pool.query(
    `UPDATE productos
     SET activo = false
     WHERE id = $1 AND cooperativa_id = $2 AND activo = true`,
    [id, cooperativaId],
  );

  return resultado.rowCount === 1;
}

/**
 * Lista los productos activos de una cooperativa, ordenados y paginados por identificador.
 *
 * @param cooperativaId Identificador de la cooperativa consultada.
 * @param pagina Número de página, con veinte productos por página.
 * @returns Productos activos de la página solicitada.
 */
export async function listarProductos(
  cooperativaId: number,
  pagina: number,
): Promise<Producto[]> {
  const offset = (pagina - 1) * productosPorPagina;
  if (offset > 2147483647) {
    return [];
  }

  const resultado = await pool.query<FilaProducto>(
    `SELECT id, nombre, precio, stock
     FROM productos
     WHERE cooperativa_id = $1 AND activo = true
     ORDER BY id
     LIMIT $2 OFFSET $3`,
    [cooperativaId, productosPorPagina, offset],
  );

  return resultado.rows.map(convertirFila);
}
