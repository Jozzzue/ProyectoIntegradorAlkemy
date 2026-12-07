import type { RequestHandler } from "express";
import { listarVentas as listarVentasServicio } from "../servicios/ventas";

const errorSolicitudInvalida = { error: "Solicitud inválida" };

/**
 * Rechaza filtros no admitidos y lista las ventas de la cooperativa autenticada.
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
