import { pool } from "../bd";
import { crearToken } from "../seguridad/jwt";
import { verificarContraseña } from "../seguridad/contraseñas";
import type { RespuestaLogin, RolUsuario } from "../types";

interface CredencialUsuario {
  id: number;
  hashContraseña: string;
  rol: RolUsuario;
  cooperativaId: number | null;
}

/**
 * Busca al usuario por email y devuelve un token solo si la contraseña coincide.
 *
 * @param email Correo normalizado del usuario que inicia sesión.
 * @param contraseña Contraseña proporcionada por el usuario.
 * @returns Datos de sesión autenticada o `null` si las credenciales no coinciden.
 */
export async function iniciarSesion(email: string, contraseña: string): Promise<RespuestaLogin | null> {
  const resultado = await pool.query<CredencialUsuario>(
    `SELECT id, password_hash AS "hashContraseña", rol, cooperativa_id AS "cooperativaId"
     FROM usuarios
     WHERE email = $1`,
    [email],
  );
  const usuario = resultado.rows[0];
  const contraseñaValida = await verificarContraseña(contraseña, usuario?.hashContraseña);

  if (!usuario || !contraseñaValida) {
    return null;
  }

  const datosUsuario = {
    id: usuario.id,
    rol: usuario.rol,
    cooperativaId: usuario.cooperativaId,
  };

  return {
    token: crearToken(datosUsuario),
    rol: datosUsuario.rol,
    cooperativaId: datosUsuario.cooperativaId,
  };
}
