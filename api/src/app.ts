import express, { type ErrorRequestHandler } from "express";
import { iniciarSesion } from "./servicios/autenticacion";
import rutasPedidos from "./rutas/pedidos";
import rutasProductos from "./rutas/productos";
import rutasVentas from "./rutas/ventas";

const app = express();

app.use((request, response, next) => {
  if (request.get("Origin") === "http://localhost:5173") {
    response.setHeader("Access-Control-Allow-Origin", "http://localhost:5173");
  }
  response.setHeader(
    "Access-Control-Allow-Headers",
    "Content-Type, Authorization",
  );
  response.setHeader(
    "Access-Control-Allow-Methods",
    "GET, POST, PATCH, DELETE, OPTIONS",
  );

  if (request.method === "OPTIONS") {
    response.sendStatus(204);
    return;
  }

  next();
});
app.use(express.json());
app.use("/productos", rutasProductos);
app.use("/pedidos", rutasPedidos);
app.use("/ventas", rutasVentas);

interface CredencialesLogin {
  email: string;
  password: string;
}

/**
 * Valida los campos de credenciales admitidos por el endpoint de inicio de sesión.
 *
 * @param valor Cuerpo JSON recibido en la solicitud.
 * @returns `true` si contiene correo y contraseña no vacíos dentro del límite admitido.
 */
function esCredencialesLogin(valor: unknown): valor is CredencialesLogin {
  if (typeof valor !== "object" || valor === null || Array.isArray(valor)) {
    return false;
  }

  const credenciales = valor as Record<string, unknown>;

  return (
    typeof credenciales.email === "string" &&
    credenciales.email.length > 0 &&
    typeof credenciales.password === "string" &&
    credenciales.password.length > 0 &&
    credenciales.password.length <= 200
  );
}

/**
 * Identifica los errores de sintaxis JSON producidos por el parser de Express.
 *
 * @param error Error recibido por el manejador global.
 * @returns `true` si corresponde a un cuerpo JSON malformado.
 */
function esErrorJsonInvalido(error: unknown): boolean {
  if (typeof error !== "object" || error === null) {
    return false;
  }

  const errorParser = error as { status?: unknown; type?: unknown };

  return errorParser.status === 400 && errorParser.type === "entity.parse.failed";
}

/**
 * Autentica las credenciales del cuerpo y responde con sesión o error HTTP.
 *
 * @param request Solicitud con correo y contraseña.
 * @param response Respuesta HTTP con los datos de sesión o el error correspondiente.
 * @returns Promesa que se resuelve cuando finaliza la respuesta.
 */
app.post("/login", async (request, response) => {
  const cuerpo: unknown = request.body;

  if (!esCredencialesLogin(cuerpo)) {
    response.status(400).json({ error: "Solicitud inválida" });
    return;
  }

  const resultado = await iniciarSesion(cuerpo.email.toLowerCase(), cuerpo.password);

  if (!resultado) {
    response.status(401).json({ error: "Credenciales inválidas" });
    return;
  }

  response.status(200).json(resultado);
});

app.get("/health", (_request, response) => {
  response.status(200).json({ status: "ok" });
});

const manejadorErrores: ErrorRequestHandler = (error, _request, response, _next) => {
  if (response.headersSent) {
    _next(error);
    return;
  }

  if (esErrorJsonInvalido(error)) {
    response.status(400).json({ error: "Solicitud inválida" });
    return;
  }

  response.status(500).json({ error: "Error interno del servidor" });
};

app.use(manejadorErrores);

export default app;
