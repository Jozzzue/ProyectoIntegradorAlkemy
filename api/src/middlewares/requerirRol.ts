import type { RequestHandler } from "express";
import type { RolUsuario } from "../types";

/**
 * Restringe una ruta a los roles indicados; una solicitud no autenticada recibe 401.
 *
 * @param rolesPermitidos Roles autorizados para continuar a la ruta.
 * @returns Middleware que responde 401 o 403, o continúa si el rol está permitido.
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
