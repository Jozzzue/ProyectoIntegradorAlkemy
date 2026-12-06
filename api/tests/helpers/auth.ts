import type { Express } from "express";
import request from "supertest";
import { pool } from "../../src/bd";
import { crearHashContraseña } from "../../src/seguridad/contraseñas";
import type { RolUsuario } from "../../src/types";

export const emailCooperativa = "cooperativa@test.invalid";
export const emailComprador = "comprador@test.invalid";
export const contraseñaCooperativa = "clave-falsa-de-pruebas-cooperativa";
export const contraseñaComprador = "clave-falsa-de-pruebas-comprador";

export interface HashesUsuariosPrueba {
  cooperativa: string;
  comprador: string;
}

export interface UsuariosPrueba {
  cooperativaId: number;
  usuarioCooperativaId: number;
  usuarioCompradorId: number;
}

/**
 * Genera los hashes de las credenciales compartidas por los tests de integración.
 */
export async function crearHashesUsuariosPrueba(): Promise<HashesUsuariosPrueba> {
  const [cooperativa, comprador] = await Promise.all([
    crearHashContraseña(contraseñaCooperativa),
    crearHashContraseña(contraseñaComprador),
  ]);

  return { cooperativa, comprador };
}

/**
 * Inserta usuarios autenticables y su cooperativa en la base de pruebas.
 */
export async function insertarUsuariosDePrueba(
  hashes: HashesUsuariosPrueba,
): Promise<UsuariosPrueba> {
  const cooperativa = await pool.query<{ id: number }>(
    "INSERT INTO cooperativas (nombre) VALUES ($1) RETURNING id",
    ["Cooperativa para pruebas de integración"],
  );
  const cooperativaId = cooperativa.rows[0]?.id;

  if (cooperativaId === undefined) {
    throw new Error("No se pudo crear la cooperativa de prueba.");
  }

  const usuarios = await pool.query<{ id: number; rol: RolUsuario }>(
    `INSERT INTO usuarios (email, password_hash, rol, cooperativa_id)
     VALUES ($1, $2, 'cooperativa', $3), ($4, $5, 'comprador', NULL)
     RETURNING id, rol`,
    [
      emailCooperativa,
      hashes.cooperativa,
      cooperativaId,
      emailComprador,
      hashes.comprador,
    ],
  );
  const usuarioCooperativaId = usuarios.rows.find((usuario) => usuario.rol === "cooperativa")?.id;
  const usuarioCompradorId = usuarios.rows.find((usuario) => usuario.rol === "comprador")?.id;

  if (usuarioCooperativaId === undefined || usuarioCompradorId === undefined) {
    throw new Error("No se pudieron crear los usuarios de prueba.");
  }

  return { cooperativaId, usuarioCooperativaId, usuarioCompradorId };
}

/**
 * Inicia sesión con las credenciales de prueba y devuelve el Bearer JWT.
 */
export async function obtenerTokenDePrueba(
  app: Express,
  email: string,
  password: string,
): Promise<string> {
  const respuesta = await request(app).post("/login").send({ email, password });
  const cuerpo: unknown = respuesta.body;

  if (
    respuesta.status !== 200 ||
    typeof cuerpo !== "object" ||
    cuerpo === null ||
    !("token" in cuerpo) ||
    typeof cuerpo.token !== "string"
  ) {
    throw new Error("No se pudo iniciar sesión con el usuario de prueba.");
  }

  return cuerpo.token;
}
