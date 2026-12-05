import type { RequestHandler } from "express";
import jwt, { type JwtPayload } from "jsonwebtoken";
import { obtenerSecretoJwt } from "../seguridad/jwt";
import type { UsuarioAutenticado } from "../types";

const errorNoAutenticado = { error: "No autenticado" };

function esIdentificadorValido(valor: unknown): valor is number {
  return typeof valor === "number" && Number.isInteger(valor) && valor >= 1 && valor <= 2147483647;
}

function obtenerUsuario(payload: string | JwtPayload): UsuarioAutenticado | null {
  if (typeof payload !== "object" || payload === null) {
    return null;
  }

  const sub = payload.sub;
  const rol: unknown = payload.rol;
  const cooperativaId: unknown = payload.cooperativaId;

  if (typeof sub !== "string" || !/^[1-9]\d*$/.test(sub)) {
    return null;
  }

  const id = Number(sub);
  if (!esIdentificadorValido(id) || (rol !== "cooperativa" && rol !== "comprador")) {
    return null;
  }

  if (rol === "cooperativa") {
    if (!esIdentificadorValido(cooperativaId)) {
      return null;
    }

    return { id, rol, cooperativaId };
  }

  if (cooperativaId !== null) {
    return null;
  }

  return { id, rol, cooperativaId: null };
}

/**
 * Valida el Bearer JWT y adjunta sus datos de usuario a la solicitud.
 */
export const autenticar: RequestHandler = (request, response, next) => {
  const autorizacion = request.get("authorization");
  const coincidencia = autorizacion?.match(/^Bearer\s+(\S+)$/i);

  if (!coincidencia) {
    response.status(401).json(errorNoAutenticado);
    return;
  }

  try {
    const payload = jwt.verify(coincidencia[1], obtenerSecretoJwt(), { algorithms: ["HS256"] });
    const usuario = obtenerUsuario(payload);

    if (!usuario) {
      response.status(401).json(errorNoAutenticado);
      return;
    }

    request.usuario = usuario;
    next();
  } catch (error) {
    if (error instanceof jwt.JsonWebTokenError) {
      response.status(401).json(errorNoAutenticado);
      return;
    }

    next(error);
  }
};
