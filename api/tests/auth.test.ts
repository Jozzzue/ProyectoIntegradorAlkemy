import express from "express";
import jwt, { type JwtPayload, type SignOptions } from "jsonwebtoken";
import request from "supertest";
import { beforeAll, beforeEach, describe, expect, it } from "vitest";
import { autenticar } from "../src/middlewares/autenticar";
import { requerirRol } from "../src/middlewares/requerirRol";
import { crearHashContraseña } from "../src/seguridad/contraseñas";
import { pool } from "../src/bd";
import app from "../src/app";

const emailCooperativa = "cooperativa@test.invalid";
const emailComprador = "comprador@test.invalid";
const contraseñaCooperativa = "clave-falsa-de-pruebas-cooperativa";
const contraseñaComprador = "clave-falsa-de-pruebas-comprador";
const secretoPruebas = process.env.JWT_SECRET;

if (!secretoPruebas) {
  throw new Error("JWT_SECRET de pruebas no fue configurada.");
}

const appProtegida = express();
appProtegida.get(
  "/cooperativa",
  autenticar,
  requerirRol("cooperativa"),
  (request, response) => response.status(200).json({ usuario: request.usuario }),
);

let cooperativaId: number;
let usuarioCooperativaId: number;
let hashContraseñaCooperativa: string;
let hashContraseñaComprador: string;

async function insertarUsuariosDePrueba(): Promise<void> {
  const cooperativa = await pool.query<{ id: number }>(
    "INSERT INTO cooperativas (nombre) VALUES ($1) RETURNING id",
    ["Cooperativa para pruebas de autenticación"],
  );
  const id = cooperativa.rows[0]?.id;

  if (id === undefined) {
    throw new Error("No se pudo crear la cooperativa de prueba.");
  }

  cooperativaId = id;
  const usuarios = await pool.query<{ id: number }>(
    `INSERT INTO usuarios (email, password_hash, rol, cooperativa_id)
     VALUES ($1, $2, 'cooperativa', $3), ($4, $5, 'comprador', NULL)
     RETURNING id`,
    [
      emailCooperativa,
      hashContraseñaCooperativa,
      cooperativaId,
      emailComprador,
      hashContraseñaComprador,
    ],
  );
  const idUsuario = usuarios.rows[0]?.id;

  if (idUsuario === undefined) {
    throw new Error("No se pudo crear el usuario de prueba.");
  }

  usuarioCooperativaId = idUsuario;
}

function firmarToken(
  claims: object,
  secreto = secretoPruebas,
  expiresIn: SignOptions["expiresIn"] = "1h",
): string {
  return jwt.sign(claims, secreto, { algorithm: "HS256", expiresIn });
}

function tokenSinFirma(algoritmo: string): string {
  const encabezado = Buffer.from(JSON.stringify({ alg: algoritmo, typ: "JWT" })).toString("base64url");
  const claims = Buffer.from(
    JSON.stringify({ sub: String(usuarioCooperativaId), rol: "cooperativa", cooperativaId }),
  ).toString("base64url");

  return `${encabezado}.${claims}.`;
}

function verificarTokenEmitido(token: string): JwtPayload {
  const payload = jwt.verify(token, secretoPruebas, { algorithms: ["HS256"] });

  if (typeof payload === "string") {
    throw new Error("El JWT emitido no contiene un objeto de claims.");
  }

  return payload;
}

function extraerToken(body: unknown): string {
  if (typeof body !== "object" || body === null || !("token" in body) || typeof body.token !== "string") {
    throw new Error("La respuesta de login no contiene un token.");
  }

  return body.token;
}

const casosDeTokensInvalidos: Array<{ caso: string; crearToken: () => string }> = [
  { caso: "token mal formado", crearToken: () => "no-es-un-jwt" },
  { caso: "token sin firma", crearToken: () => tokenSinFirma("HS256") },
  { caso: "algoritmo none", crearToken: () => tokenSinFirma("none") },
  {
    caso: "firma incorrecta",
    crearToken: () =>
      firmarToken(
        { sub: String(usuarioCooperativaId), rol: "cooperativa", cooperativaId },
        `${secretoPruebas}-incorrecto`,
      ),
  },
  {
    caso: "token vencido",
    crearToken: () =>
      firmarToken(
        { sub: String(usuarioCooperativaId), rol: "cooperativa", cooperativaId },
        secretoPruebas,
        -1,
      ),
  },
];

beforeAll(async () => {
  hashContraseñaCooperativa = await crearHashContraseña(contraseñaCooperativa);
  hashContraseñaComprador = await crearHashContraseña(contraseñaComprador);
});

beforeEach(async () => {
  await insertarUsuariosDePrueba();
});

describe("POST /login", () => {
  it("inicia sesión para una cooperativa y emite claims JWT por ocho horas", async () => {
    const response = await request(app).post("/login").send({
      email: emailCooperativa,
      password: contraseñaCooperativa,
    });

    expect(response.status).toBe(200);
    expect(response.body.rol).toBe("cooperativa");
    expect(response.body.cooperativaId).toBe(cooperativaId);

    const payload = verificarTokenEmitido(extraerToken(response.body));
    expect(payload).toMatchObject({
      sub: String(usuarioCooperativaId),
      rol: "cooperativa",
      cooperativaId,
    });
    if (typeof payload.exp !== "number" || typeof payload.iat !== "number") {
      throw new Error("El JWT emitido no tiene expiración o emisión.");
    }

    expect(payload.exp - payload.iat).toBe(8 * 60 * 60);
  });

  it("inicia sesión para un comprador con cooperativaId nulo", async () => {
    const response = await request(app).post("/login").send({
      email: emailComprador,
      password: contraseñaComprador,
    });

    expect(response.status).toBe(200);
    expect(response.body.rol).toBe("comprador");
    expect(response.body.cooperativaId).toBeNull();
    expect(verificarTokenEmitido(extraerToken(response.body))).toMatchObject({
      sub: expect.any(String),
      rol: "comprador",
      cooperativaId: null,
    });
  });

  it("normaliza el email a minúsculas", async () => {
    const response = await request(app).post("/login").send({
      email: emailCooperativa.toUpperCase(),
      password: contraseñaCooperativa,
    });

    expect(response.status).toBe(200);
    expect(response.body.rol).toBe("cooperativa");
  });

  it("responde igual para una contraseña incorrecta y un email inexistente", async () => {
    const contraseñaIncorrecta = await request(app).post("/login").send({
      email: emailCooperativa,
      password: "contraseña-incorrecta",
    });
    const emailInexistente = await request(app).post("/login").send({
      email: "desconocido@test.invalid",
      password: "contraseña-incorrecta",
    });

    expect(contraseñaIncorrecta.status).toBe(401);
    expect(emailInexistente.status).toBe(401);
    expect(contraseñaIncorrecta.body).toEqual({ error: "Credenciales inválidas" });
    expect(emailInexistente.body).toEqual(contraseñaIncorrecta.body);
  });

  it("no impone un máximo de longitud al email que el contrato no define", async () => {
    const response = await request(app).post("/login").send({
      email: `${"a".repeat(255)}@test.invalid`,
      password: "cualquier-contraseña",
    });

    expect(response.status).toBe(401);
    expect(response.body).toEqual({ error: "Credenciales inválidas" });
  });

  it("rechaza un body vacío", async () => {
    const response = await request(app).post("/login").set("Content-Type", "application/json");

    expect(response.status).toBe(400);
    expect(response.body).toEqual({ error: "Solicitud inválida" });
  });

  it.each([
    ["email ausente", { password: contraseñaCooperativa }],
    ["password ausente", { email: emailCooperativa }],
    ["email no string", { email: 123, password: contraseñaCooperativa }],
    ["password no string", { email: emailCooperativa, password: 123 }],
    ["email vacío", { email: "", password: contraseñaCooperativa }],
    ["password vacío", { email: emailCooperativa, password: "" }],
    ["password de más de 200 caracteres", { email: emailCooperativa, password: "x".repeat(201) }],
  ])("rechaza un body inválido: %s", async (_caso, cuerpo) => {
    const response = await request(app).post("/login").send(cuerpo);

    expect(response.status).toBe(400);
    expect(response.body).toEqual({ error: "Solicitud inválida" });
  });

  it("responde 400 para JSON mal formado", async () => {
    const response = await request(app)
      .post("/login")
      .set("Content-Type", "application/json")
      .send('{"email":');

    expect(response.status).toBe(400);
    expect(response.body).toEqual({ error: "Solicitud inválida" });
  });
});

describe("middleware de autenticación y rol", () => {
  it("responde 401 si falta el token", async () => {
    const response = await request(appProtegida).get("/cooperativa");

    expect(response.status).toBe(401);
    expect(response.body).toEqual({ error: "No autenticado" });
  });

  it.each(["Basic token", "Bearer", "Bearer dos partes token"])(
    "responde 401 para una cabecera Authorization mal formada: %s",
    async (autorizacion) => {
      const response = await request(appProtegida)
        .get("/cooperativa")
        .set("Authorization", autorizacion);

      expect(response.status).toBe(401);
      expect(response.body).toEqual({ error: "No autenticado" });
    },
  );

  it.each(casosDeTokensInvalidos)("responde 401 para $caso", async ({ crearToken }) => {
    const response = await request(appProtegida)
      .get("/cooperativa")
      .set("Authorization", `Bearer ${crearToken()}`);

    expect(response.status).toBe(401);
    expect(response.body).toEqual({ error: "No autenticado" });
  });

  it("rechaza claims incompletos o incoherentes", async () => {
    const claimsInvalidos = [
      firmarToken({ rol: "cooperativa", cooperativaId }),
      firmarToken({
        sub: String(usuarioCooperativaId),
        rol: "cooperativa",
        cooperativaId: null,
      }),
      firmarToken({ sub: String(usuarioCooperativaId), rol: "comprador", cooperativaId }),
    ];

    for (const token of claimsInvalidos) {
      const response = await request(appProtegida)
        .get("/cooperativa")
        .set("Authorization", `Bearer ${token}`);

      expect(response.status).toBe(401);
      expect(response.body).toEqual({ error: "No autenticado" });
    }
  });

  it("responde 403 si un comprador accede a una ruta de cooperativa", async () => {
    const login = await request(app).post("/login").send({
      email: emailComprador,
      password: contraseñaComprador,
    });
    const response = await request(appProtegida)
      .get("/cooperativa")
      .set("Authorization", `Bearer ${extraerToken(login.body)}`);

    expect(login.status).toBe(200);
    expect(response.status).toBe(403);
    expect(response.body).toEqual({ error: "Acceso prohibido" });
  });

  it("permite el token de una cooperativa en una ruta de cooperativa", async () => {
    const login = await request(app).post("/login").send({
      email: emailCooperativa,
      password: contraseñaCooperativa,
    });
    const response = await request(appProtegida)
      .get("/cooperativa")
      .set("Authorization", `Bearer ${extraerToken(login.body)}`);

    expect(response.status).toBe(200);
    expect(response.body.usuario).toEqual({
      id: usuarioCooperativaId,
      rol: "cooperativa",
      cooperativaId,
    });
  });
});
