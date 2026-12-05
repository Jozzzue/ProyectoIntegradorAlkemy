import type { RequestHandler } from "express";
import type { RolUsuario } from "../types";

/**
 * Restringe una ruta a los roles indicados; una solicitud no autenticada recibe 401.
 */
export function requerirRol(...rolesPermitidos: RolUsuario[]): RequestHandler {
  return (request, response, next) => {
    if (!request.usuario) {
      response.status(401).json({ error: "No autenticado" });
      return;
    }

    if (!rolesPermitidos.includes(request.usuario.rol)) {
      response.status(403).json({ error: "Acceso prohibido" });
      return;
    }

    next();
  };
}
