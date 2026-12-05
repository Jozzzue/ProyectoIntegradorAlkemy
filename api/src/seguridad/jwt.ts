import jwt from "jsonwebtoken";
import type { UsuarioAutenticado } from "../types";

/**
 * Obtiene el secreto JWT y rechaza configuraciones ausentes o demasiado cortas.
 */
export function obtenerSecretoJwt(): string {
  const secreto = process.env.JWT_SECRET;

  if (!secreto) {
    throw new Error("JWT_SECRET es obligatoria para iniciar la API.");
  }

  if (secreto.length < 32) {
    throw new Error("JWT_SECRET debe tener al menos 32 caracteres.");
  }

  return secreto;
}

/**
 * Firma un token de usuario con HS256 y una vigencia de ocho horas.
 */
export function crearToken(usuario: UsuarioAutenticado): string {
  return jwt.sign(
    {
      sub: String(usuario.id),
      rol: usuario.rol,
      cooperativaId: usuario.cooperativaId,
    },
    obtenerSecretoJwt(),
    { algorithm: "HS256", expiresIn: 8 * 60 * 60 },
  );
}
