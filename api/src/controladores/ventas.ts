import type { RequestHandler } from "express";
import { listarVentas as listarVentasServicio } from "../servicios/ventas";

const errorSolicitudInvalida = { error: "Solicitud inválida" };

/**
 * Rechaza filtros no admitidos y lista las ventas de la cooperativa autenticada.
 *
 * @param request Solicitud de consulta con el usuario autenticado.
 * @param response Respuesta HTTP donde se envían las ventas o un error.
 * @returns Promesa que se resuelve cuando finaliza la respuesta.
 */
export const listarVentas: RequestHandler = async (request, response) => {
  if (Object.keys(request.query).length > 0) {
    response.status(400).json(errorSolicitudInvalida);
    return;
  }

  const cooperativaId = request.usuario?.cooperativaId;
  if (cooperativaId === undefined || cooperativaId === null) {
    response.status(403).json({ error: "Acceso prohibido" });
    return;
  }

  const ventas = await listarVentasServicio(cooperativaId);
  response.status(200).json({ ventas });
};
