import { pool } from "../bd";

export interface VentaMensualProducto {
  mes: string;
  productoId: number;
  nombre: string;
  unidades: number;
  importe: number;
}

interface FilaVentaMensualProducto {
  mes: string;
  producto_id: number;
  nombre: string;
  unidades: string | number;
  importe: string | number;
}

/**
 * Agrupa los pedidos entregados de una cooperativa por mes local y producto.
 *
 * @param cooperativaId Identificador de la cooperativa consultada.
 * @returns Unidades e importe por producto y mes, calculados con el precio histórico.
 */
export async function listarVentas(cooperativaId: number): Promise<VentaMensualProducto[]> {
  const resultado = await pool.query<FilaVentaMensualProducto>(
    `SELECT
       to_char(h.fecha AT TIME ZONE 'America/Argentina/Jujuy', 'YYYY-MM') AS mes,
       pi.producto_id,
       prod.nombre,
       SUM(pi.cantidad) AS unidades,
       SUM(pi.cantidad * pi.precio_unitario) AS importe
     FROM pedidos p
     JOIN pedido_historial h
       ON h.pedido_id = p.id AND h.estado = 'entregado'
     JOIN pedido_items pi ON pi.pedido_id = p.id
     JOIN productos prod ON prod.id = pi.producto_id
     WHERE p.cooperativa_id = $1 AND p.estado = 'entregado'
     GROUP BY 1, pi.producto_id, prod.nombre
     ORDER BY 1 DESC, pi.producto_id ASC`,
    [cooperativaId],
  );

  return resultado.rows.map((fila) => ({
    mes: fila.mes,
    productoId: fila.producto_id,
    nombre: fila.nombre,
    unidades: Number(fila.unidades),
    importe: Number(fila.importe),
  }));
}
