import request from "supertest";
import { beforeAll, beforeEach, describe, expect, it } from "vitest";
import { pool } from "../src/bd";
import app from "../src/app";
import {
  contraseñaComprador,
  contraseñaCooperativa,
  crearHashesUsuariosPrueba,
  emailComprador,
  emailCooperativa,
  insertarUsuariosDePrueba,
  obtenerTokenDePrueba,
  type HashesUsuariosPrueba,
} from "./helpers/auth";

const errorSolicitudInvalida = { error: "Solicitud inválida" };
const errorStockInsuficiente = {
  error: "La cantidad solicitada supera el stock disponible.",
};
const maximoEntero = 2147483647;

interface DatosProductoPrueba {
  id: number;
}

interface DatosPedidoPrueba {
  id: number;
  comprador_id: number;
  cooperativa_id: number;
  total: string;
  creado_en: Date;
}

interface EstadoGuardadoPrueba {
  estado: string;
  cantidad_historial: string;
}

type EstadoPedidoPrueba = "recibido" | "preparado" | "entregado";

let hashesUsuarios: HashesUsuariosPrueba;
let cooperativaId: number;
let compradorId: number;
let tokenComprador: string;
let tokenCooperativa: string;

async function insertarCooperativa(nombre: string, activa = true): Promise<number> {
  const resultado = await pool.query<{ id: number }>(
    "INSERT INTO cooperativas (nombre, activa) VALUES ($1, $2) RETURNING id",
    [nombre, activa],
  );
  const id = resultado.rows[0]?.id;
  if (id === undefined) {
    throw new Error("No se pudo crear la cooperativa de prueba.");
  }
  return id;
}

async function insertarProducto(
  idCooperativa: number,
  nombre: string,
  precio: string,
  stock: number,
  activo = true,
): Promise<number> {
  const resultado = await pool.query<DatosProductoPrueba>(
    `INSERT INTO productos (cooperativa_id, nombre, precio, stock, activo)
     VALUES ($1, $2, $3, $4, $5)
     RETURNING id`,
    [idCooperativa, nombre, precio, stock, activo],
  );
  const id = resultado.rows[0]?.id;
  if (id === undefined) {
    throw new Error("No se pudo crear el producto de prueba.");
  }
  return id;
}

async function enviarPedido(
  cuerpo: unknown,
  token: string | null = tokenComprador,
): Promise<request.Response> {
  const solicitud = request(app).post("/pedidos").set("Content-Type", "application/json");
  if (token) {
    solicitud.set("Authorization", `Bearer ${token}`);
  }
  return solicitud.send(JSON.stringify(cuerpo));
}

async function obtenerStock(productoId: number): Promise<number> {
  const resultado = await pool.query<{ stock: number }>(
    "SELECT stock FROM productos WHERE id = $1",
    [productoId],
  );
  const stock = resultado.rows[0]?.stock;
  if (stock === undefined) {
    throw new Error("No se pudo consultar el stock del producto de prueba.");
  }
  return stock;
}

async function insertarPedidoPrueba(
  idComprador: number,
  idCooperativa: number,
  productoId: number,
  estado: EstadoPedidoPrueba = "recibido",
): Promise<number> {
  const resultado = await pool.query<{ id: number }>(
    `INSERT INTO pedidos (comprador_id, cooperativa_id, estado, total)
     VALUES ($1, $2, $3, $4)
     RETURNING id`,
    [idComprador, idCooperativa, estado, "19.99"],
  );
  const pedidoId = resultado.rows[0]?.id;
  if (pedidoId === undefined) {
    throw new Error("No se pudo crear el pedido de prueba.");
  }

  await pool.query(
    `INSERT INTO pedido_items (pedido_id, producto_id, cantidad, precio_unitario)
     VALUES ($1, $2, 1, $3)`,
    [pedidoId, productoId, "19.99"],
  );
  const historial =
    estado === "recibido"
      ? ["recibido"]
      : estado === "preparado"
        ? ["recibido", "preparado"]
        : ["recibido", "preparado", "entregado"];
  for (const estadoHistorial of historial) {
    await pool.query("INSERT INTO pedido_historial (pedido_id, estado) VALUES ($1, $2)", [
      pedidoId,
      estadoHistorial,
    ]);
  }
  return pedidoId;
}

async function insertarUsuarioCooperativaPrueba(idCooperativa: number): Promise<string> {
  const email = `cooperativa-${idCooperativa}@test.invalid`;
  await pool.query(
    `INSERT INTO usuarios (email, password_hash, rol, cooperativa_id)
     VALUES ($1, $2, 'cooperativa', $3)`,
    [email, hashesUsuarios.cooperativa, idCooperativa],
  );
  return obtenerTokenDePrueba(app, email, contraseñaCooperativa);
}

async function insertarCompradorPrueba(): Promise<number> {
  const resultado = await pool.query<{ id: number }>(
    `INSERT INTO usuarios (email, password_hash, rol, cooperativa_id)
     VALUES ($1, $2, 'comprador', NULL)
     RETURNING id`,
    [`comprador-alternativo-${compradorId}@test.invalid`, hashesUsuarios.comprador],
  );
  const id = resultado.rows[0]?.id;
  if (id === undefined) {
    throw new Error("No se pudo crear el comprador alternativo de prueba.");
  }
  return id;
}

async function enviarCambioEstado(
  id: string | number,
  cuerpo: unknown,
  token: string | null = tokenCooperativa,
): Promise<request.Response> {
  const solicitud = request(app)
    .patch(`/pedidos/${id}/estado`)
    .set("Content-Type", "application/json");
  if (token) {
    solicitud.set("Authorization", `Bearer ${token}`);
  }
  return solicitud.send(JSON.stringify(cuerpo));
}

async function enviarListado(
  token: string | null = tokenCooperativa,
  consulta: Record<string, string> = {},
): Promise<request.Response> {
  const solicitud = request(app).get("/pedidos").query(consulta);
  if (token) {
    solicitud.set("Authorization", `Bearer ${token}`);
  }
  return solicitud;
}

async function obtenerEstadoGuardado(pedidoId: number): Promise<EstadoGuardadoPrueba> {
  const resultado = await pool.query<EstadoGuardadoPrueba>(
    `SELECT estado,
            (SELECT count(*) FROM pedido_historial WHERE pedido_id = $1) AS cantidad_historial
     FROM pedidos
     WHERE id = $1`,
    [pedidoId],
  );
  const pedido = resultado.rows[0];
  if (!pedido) {
    throw new Error("No se pudo consultar el pedido de prueba.");
  }
  return pedido;
}

beforeAll(async () => {
  hashesUsuarios = await crearHashesUsuariosPrueba();
});

beforeEach(async () => {
  const usuarios = await insertarUsuariosDePrueba(hashesUsuarios);
  cooperativaId = usuarios.cooperativaId;
  compradorId = usuarios.usuarioCompradorId;
  [tokenComprador, tokenCooperativa] = await Promise.all([
    obtenerTokenDePrueba(app, emailComprador, contraseñaComprador),
    obtenerTokenDePrueba(app, emailCooperativa, contraseñaCooperativa),
  ]);
});

describe("POST /pedidos", () => {
  it("crea el pedido, registra el historial y descuenta el stock", async () => {
    const productoId = await insertarProducto(cooperativaId, "Miel", "12.34", 5);
    const respuesta = await enviarPedido({
      cooperativaId,
      items: [{ productoId, cantidad: 2 }],
    });

    expect(respuesta.status).toBe(201);
    expect(respuesta.body).toMatchObject({
      id: expect.any(Number),
      cooperativaId,
      estado: "recibido",
      total: 24.68,
      creadoEn: expect.any(String),
      items: [{ productoId, nombre: "Miel", cantidad: 2, precioUnitario: 12.34 }],
      historial: [{ estado: "recibido", fecha: expect.any(String) }],
    });
    expect(new Date(respuesta.body.creadoEn).toISOString()).toBe(respuesta.body.creadoEn);
    expect(new Date(respuesta.body.historial[0].fecha).toISOString()).toBe(
      respuesta.body.historial[0].fecha,
    );
    expect(await obtenerStock(productoId)).toBe(3);

    const guardado = await pool.query<DatosPedidoPrueba>(
      `SELECT id, comprador_id, cooperativa_id, total, creado_en
       FROM pedidos WHERE id = $1`,
      [respuesta.body.id],
    );
    expect(guardado.rows[0]).toMatchObject({
      comprador_id: compradorId,
      cooperativa_id: cooperativaId,
      total: "24.68",
    });
    const itemGuardado = await pool.query<{ precio_unitario: string }>(
      "SELECT precio_unitario FROM pedido_items WHERE pedido_id = $1",
      [respuesta.body.id],
    );
    expect(itemGuardado.rows[0]?.precio_unitario).toBe("12.34");
  });

  it("acepta una cantidad igual al stock disponible", async () => {
    const productoId = await insertarProducto(cooperativaId, "Queso", "1.00", 3);
    const respuesta = await enviarPedido({
      cooperativaId,
      items: [{ productoId, cantidad: 3 }],
    });

    expect(respuesta.status).toBe(201);
    expect(await obtenerStock(productoId)).toBe(0);
  });

  it("rechaza cantidad mayor al stock sin crear un pedido ni cambiar el stock", async () => {
    const productoId = await insertarProducto(cooperativaId, "Harina", "2.00", 2);
    const respuesta = await enviarPedido({
      cooperativaId,
      items: [{ productoId, cantidad: 3 }],
    });

    expect(respuesta.status).toBe(409);
    expect(respuesta.body).toEqual(errorStockInsuficiente);
    expect(await obtenerStock(productoId)).toBe(2);
    const pedidos = await pool.query<{ count: string }>("SELECT count(*) FROM pedidos");
    expect(pedidos.rows[0]?.count).toBe("0");
  });

  it("rechaza stock cero sin crear el pedido", async () => {
    const productoId = await insertarProducto(cooperativaId, "Producto agotado", "2.00", 0);
    const respuesta = await enviarPedido({
      cooperativaId,
      items: [{ productoId, cantidad: 1 }],
    });

    expect(respuesta.status).toBe(409);
    expect(respuesta.body).toEqual(errorStockInsuficiente);
    expect(await obtenerStock(productoId)).toBe(0);
    const pedidos = await pool.query<{ count: string }>("SELECT count(*) FROM pedidos");
    expect(pedidos.rows[0]?.count).toBe("0");
  });

  it("revierte el pedido y todos los descuentos si un item posterior no tiene stock", async () => {
    const productoConStock = await insertarProducto(cooperativaId, "Primero", "3.25", 4);
    const productoAgotado = await insertarProducto(cooperativaId, "Segundo", "5.00", 0);
    const respuesta = await enviarPedido({
      cooperativaId,
      items: [
        { productoId: productoAgotado, cantidad: 1 },
        { productoId: productoConStock, cantidad: 2 },
      ],
    });

    expect(respuesta.status).toBe(409);
    expect(respuesta.body).toEqual(errorStockInsuficiente);
    expect(await obtenerStock(productoConStock)).toBe(4);
    expect(await obtenerStock(productoAgotado)).toBe(0);
    const conteos = await pool.query<{ pedidos: string; items: string; historial: string }>(
      `SELECT
         (SELECT count(*) FROM pedidos) AS pedidos,
         (SELECT count(*) FROM pedido_items) AS items,
         (SELECT count(*) FROM pedido_historial) AS historial`,
    );
    expect(conteos.rows[0]).toEqual({ pedidos: "0", items: "0", historial: "0" });
  });

  it.each([
    ["0.10", 0.3],
    ["19.99", 59.97],
  ])("calcula el total exacto para precio %s", async (precio, total) => {
    const productoId = await insertarProducto(cooperativaId, "Producto decimal", precio, 3);
    const respuesta = await enviarPedido({
      cooperativaId,
      items: [{ productoId, cantidad: 3 }],
    });

    expect(respuesta.status).toBe(201);
    expect(respuesta.body.total).toBe(total);
    expect(respuesta.body.items[0].precioUnitario).toBe(Number(precio));
  });

  it("acepta el máximo de cantidad", async () => {
    const productoId = await insertarProducto(cooperativaId, "Máximo", "0.01", maximoEntero);
    const respuesta = await enviarPedido({
      cooperativaId,
      items: [{ productoId, cantidad: maximoEntero }],
    });

    expect(respuesta.status).toBe(201);
    expect(respuesta.body.total).toBe(21474836.47);
    expect(await obtenerStock(productoId)).toBe(0);
  });

  it("acepta los máximos de cooperativaId y productoId como enteros válidos", async () => {
    const [cooperativaMaxima, productoMaximo] = await Promise.all([
      enviarPedido({
        cooperativaId: maximoEntero,
        items: [{ productoId: 1, cantidad: 1 }],
      }),
      enviarPedido({
        cooperativaId,
        items: [{ productoId: maximoEntero, cantidad: 1 }],
      }),
    ]);

    expect(cooperativaMaxima.status).toBe(404);
    expect(cooperativaMaxima.body).toEqual({ error: "Cooperativa no encontrada o inactiva." });
    expect(productoMaximo.status).toBe(404);
    expect(productoMaximo.body).toEqual({ error: "Producto no encontrado o dado de baja." });
  });

  it.each([
    ["null", null],
    ["array", []],
    ["cadena", "pedido"],
    ["número", 42],
  ])("rechaza un body que es %s", async (_caso, cuerpo) => {
    const respuesta = await enviarPedido(cuerpo);
    expect(respuesta.status).toBe(400);
    expect(respuesta.body).toEqual(errorSolicitudInvalida);
  });

  it.each([
    ["vacío", {}],
    ["sin cooperativa", { items: [{ productoId: 1, cantidad: 1 }] }],
    ["sin items", { cooperativaId, items: [] }],
    ["items no arreglo", { cooperativaId, items: { productoId: 1, cantidad: 1 } }],
    ["item no objeto", { cooperativaId, items: ["producto"] }],
    ["sin cantidad", { cooperativaId, items: [{ productoId: 1 }] }],
    ["sin producto", { cooperativaId, items: [{ cantidad: 1 }] }],
    ["campo desconocido", { cooperativaId, items: [{ productoId: 1, cantidad: 1 }], extra: 1 }],
    [
      "campo desconocido en item",
      { cooperativaId, items: [{ productoId: 1, cantidad: 1, extra: true }] },
    ],
  ])("rechaza el body %s", async (_caso, cuerpo) => {
    const respuesta = await enviarPedido(cuerpo);
    expect(respuesta.status).toBe(400);
    expect(respuesta.body).toEqual(errorSolicitudInvalida);
  });

  it.each([
    ["cero", 0],
    ["negativo", -1],
    ["decimal", 2.5],
    ["texto", "2"],
    ["fuera de rango", 2147483648],
  ])("rechaza cantidad %s", async (_caso, cantidad) => {
    const respuesta = await enviarPedido({
      cooperativaId,
      items: [{ productoId: 1, cantidad }],
    });
    expect(respuesta.status).toBe(400);
    expect(respuesta.body).toEqual(errorSolicitudInvalida);
  });

  it.each([
    ["cero", 0],
    ["negativo", -1],
    ["decimal", 1.5],
    ["texto", "1"],
    ["fuera de rango", 2147483648],
  ])("rechaza cooperativaId %s", async (_caso, id) => {
    const respuesta = await enviarPedido({ cooperativaId: id, items: [{ productoId: 1, cantidad: 1 }] });
    expect(respuesta.status).toBe(400);
    expect(respuesta.body).toEqual(errorSolicitudInvalida);
  });

  it.each([
    ["cero", 0],
    ["negativo", -1],
    ["decimal", 1.5],
    ["texto", "1"],
    ["fuera de rango", 2147483648],
  ])("rechaza productoId %s", async (_caso, id) => {
    const respuesta = await enviarPedido({
      cooperativaId,
      items: [{ productoId: id, cantidad: 1 }],
    });
    expect(respuesta.status).toBe(400);
    expect(respuesta.body).toEqual(errorSolicitudInvalida);
  });

  it("rechaza productoId repetidos", async () => {
    const respuesta = await enviarPedido({
      cooperativaId,
      items: [
        { productoId: 1, cantidad: 1 },
        { productoId: 1, cantidad: 2 },
      ],
    });
    expect(respuesta.status).toBe(400);
    expect(respuesta.body).toEqual(errorSolicitudInvalida);
  });

  it("responde 404 para una cooperativa inexistente o inactiva", async () => {
    const inactiva = await insertarCooperativa("Inactiva", false);
    const respuestas = await Promise.all([
      enviarPedido({ cooperativaId: maximoEntero, items: [{ productoId: 1, cantidad: 1 }] }),
      enviarPedido({ cooperativaId: inactiva, items: [{ productoId: 1, cantidad: 1 }] }),
    ]);

    for (const respuesta of respuestas) {
      expect(respuesta.status).toBe(404);
      expect(respuesta.body).toEqual({ error: "Cooperativa no encontrada o inactiva." });
    }
  });

  it("responde 404 para un producto inexistente o dado de baja", async () => {
    const inactivo = await insertarProducto(cooperativaId, "Baja", "1.00", 5, false);
    const respuestas = await Promise.all([
      enviarPedido({ cooperativaId, items: [{ productoId: maximoEntero, cantidad: 1 }] }),
      enviarPedido({ cooperativaId, items: [{ productoId: inactivo, cantidad: 1 }] }),
    ]);

    for (const respuesta of respuestas) {
      expect(respuesta.status).toBe(404);
      expect(respuesta.body).toEqual({ error: "Producto no encontrado o dado de baja." });
    }
  });

  it("responde 400 si el producto pertenece a otra cooperativa", async () => {
    const otraCooperativa = await insertarCooperativa("Otra cooperativa");
    const productoAjeno = await insertarProducto(otraCooperativa, "Ajeno", "1.00", 5);
    const respuesta = await enviarPedido({
      cooperativaId,
      items: [{ productoId: productoAjeno, cantidad: 1 }],
    });

    expect(respuesta.status).toBe(400);
    expect(respuesta.body).toEqual({
      error: "Todos los productos deben pertenecer a la cooperativa indicada.",
    });
  });

  it("responde 401 sin token y 403 para el rol cooperativa", async () => {
    const cuerpo = { cooperativaId, items: [{ productoId: 1, cantidad: 1 }] };
    const [sinToken, cooperativa] = await Promise.all([
      enviarPedido(cuerpo, null),
      enviarPedido(cuerpo, tokenCooperativa),
    ]);

    expect(sinToken.status).toBe(401);
    expect(sinToken.body).toEqual({ error: "No autenticado" });
    expect(cooperativa.status).toBe(403);
    expect(cooperativa.body).toEqual({ error: "Acceso prohibido" });
  });

  it("solo confirma una de dos compras simultáneas del último producto", async () => {
    const productoId = await insertarProducto(cooperativaId, "Último", "1.00", 1);
    const cuerpo = { cooperativaId, items: [{ productoId, cantidad: 1 }] };
    const respuestas = await Promise.all([enviarPedido(cuerpo), enviarPedido(cuerpo)]);

    expect(respuestas.map((respuesta) => respuesta.status).sort()).toEqual([201, 409]);
    expect(await obtenerStock(productoId)).toBe(0);
    const pedidos = await pool.query<{ count: string }>("SELECT count(*) FROM pedidos");
    expect(pedidos.rows[0]?.count).toBe("1");
  });
});

describe("PATCH /pedidos/:id/estado", () => {
  it("avanza recibido a preparado y preparado a entregado registrando las fechas", async () => {
    const productoId = await insertarProducto(cooperativaId, "Producto para estado", "19.99", 5);
    const pedidoId = await insertarPedidoPrueba(compradorId, cooperativaId, productoId);

    const preparado = await enviarCambioEstado(pedidoId, { estado: "preparado" });
    expect(preparado.status).toBe(200);
    expect(preparado.body).toMatchObject({
      id: pedidoId,
      cooperativaId,
      estado: "preparado",
      total: 19.99,
      creadoEn: expect.any(String),
      items: [{ productoId, nombre: "Producto para estado", cantidad: 1, precioUnitario: 19.99 }],
      historial: [
        { estado: "recibido", fecha: expect.any(String) },
        { estado: "preparado", fecha: expect.any(String) },
      ],
    });
    expect(new Date(preparado.body.historial[1].fecha).toISOString()).toBe(
      preparado.body.historial[1].fecha,
    );

    const entregado = await enviarCambioEstado(pedidoId, { estado: "entregado" });
    expect(entregado.status).toBe(200);
    expect(entregado.body.estado).toBe("entregado");
    expect(entregado.body.historial).toHaveLength(3);
    expect(entregado.body.historial.map((entrada: { estado: string }) => entrada.estado)).toEqual([
      "recibido",
      "preparado",
      "entregado",
    ]);
    expect(
      entregado.body.historial.map((entrada: { fecha: string }) => new Date(entrada.fecha).toISOString()),
    ).toEqual(entregado.body.historial.map((entrada: { fecha: string }) => entrada.fecha));
  });

  it.each([
    ["recibido", "entregado"],
    ["preparado", "preparado"],
    ["entregado", "preparado"],
    ["entregado", "entregado"],
  ] as const)("rechaza la transición %s a %s sin alterar pedido ni historial", async (estado, nuevoEstado) => {
    const productoId = await insertarProducto(cooperativaId, "Producto sin transición", "19.99", 5);
    const pedidoId = await insertarPedidoPrueba(compradorId, cooperativaId, productoId, estado);
    const antes = await obtenerEstadoGuardado(pedidoId);

    const respuesta = await enviarCambioEstado(pedidoId, { estado: nuevoEstado });

    expect(respuesta.status).toBe(409);
    expect(respuesta.body).toEqual({
      error: "No se permite saltar o retroceder estados del pedido.",
    });
    expect(await obtenerEstadoGuardado(pedidoId)).toEqual(antes);
  });

  it("oculta pedidos de otra cooperativa con el mismo 404 que un ID inexistente", async () => {
    const otraCooperativa = await insertarCooperativa("Otra cooperativa");
    const tokenOtraCooperativa = await insertarUsuarioCooperativaPrueba(otraCooperativa);
    const productoId = await insertarProducto(
      otraCooperativa,
      "Producto de otra cooperativa",
      "19.99",
      5,
    );
    const pedidoAjeno = await insertarPedidoPrueba(
      compradorId,
      otraCooperativa,
      productoId,
    );

    const [ajeno, inexistente] = await Promise.all([
      enviarCambioEstado(pedidoAjeno, { estado: "preparado" }),
      enviarCambioEstado(2147483647, { estado: "preparado" }, tokenOtraCooperativa),
    ]);
    const propiaCooperativaRespuesta = await enviarCambioEstado(
      pedidoAjeno,
      { estado: "preparado" },
      tokenOtraCooperativa,
    );

    expect(ajeno.status).toBe(404);
    expect(ajeno.body).toEqual({ error: "Pedido no encontrado" });
    expect(inexistente.status).toBe(404);
    expect(inexistente.body).toEqual(ajeno.body);
    expect(propiaCooperativaRespuesta.status).toBe(200);
  });

  it("responde 401 sin token y 403 para compradores", async () => {
    const [sinToken, comprador] = await Promise.all([
      enviarCambioEstado(1, { estado: "preparado" }, null),
      enviarCambioEstado(1, { estado: "preparado" }, tokenComprador),
    ]);

    expect(sinToken.status).toBe(401);
    expect(sinToken.body).toEqual({ error: "No autenticado" });
    expect(comprador.status).toBe(403);
    expect(comprador.body).toEqual({ error: "Acceso prohibido" });
  });

  it.each(["0", "-1", "1.5", "texto", "2147483648"])("rechaza el ID %s", async (id) => {
    const respuesta = await enviarCambioEstado(id, { estado: "preparado" });
    expect(respuesta.status).toBe(400);
    expect(respuesta.body).toEqual(errorSolicitudInvalida);
  });

  it.each([
    ["sin estado", {}],
    ["estado recibido", { estado: "recibido" }],
    ["estado vacío", { estado: "" }],
    ["campo desconocido", { estado: "preparado", extra: true }],
    ["arreglo", []],
    ["nulo", null],
  ])("rechaza un body inválido (%s)", async (_caso, cuerpo) => {
    const respuesta = await enviarCambioEstado(1, cuerpo);
    expect(respuesta.status).toBe(400);
    expect(respuesta.body).toEqual(errorSolicitudInvalida);
  });
});

describe("GET /pedidos", () => {
  it("limita los resultados a los pedidos visibles por cooperativa y comprador", async () => {
    const productoCooperativa = await insertarProducto(
      cooperativaId,
      "Producto propio",
      "19.99",
      5,
    );
    const otraCooperativa = await insertarCooperativa("Cooperativa ajena");
    const productoAjeno = await insertarProducto(otraCooperativa, "Producto ajeno", "19.99", 5);
    const compradorAlternativo = await insertarCompradorPrueba();
    const pedidoPropio = await insertarPedidoPrueba(
      compradorId,
      cooperativaId,
      productoCooperativa,
    );
    const pedidoOtraCooperativa = await insertarPedidoPrueba(
      compradorId,
      otraCooperativa,
      productoAjeno,
    );
    const pedidoOtroComprador = await insertarPedidoPrueba(
      compradorAlternativo,
      cooperativaId,
      productoCooperativa,
    );

    const [cooperativa, comprador] = await Promise.all([
      enviarListado(tokenCooperativa),
      enviarListado(tokenComprador),
    ]);

    expect(cooperativa.status).toBe(200);
    expect(cooperativa.body.pedidos.map((pedido: { id: number }) => pedido.id)).toEqual([
      pedidoPropio,
      pedidoOtroComprador,
    ]);
    expect(comprador.status).toBe(200);
    expect(comprador.body.pedidos.map((pedido: { id: number }) => pedido.id)).toEqual([
      pedidoPropio,
      pedidoOtraCooperativa,
    ]);
  });

  it("filtra por estado y rechaza estados inválidos", async () => {
    const productoId = await insertarProducto(cooperativaId, "Producto filtrable", "19.99", 5);
    await insertarPedidoPrueba(compradorId, cooperativaId, productoId, "recibido");
    const pedidoPreparado = await insertarPedidoPrueba(
      compradorId,
      cooperativaId,
      productoId,
      "preparado",
    );

    const respuesta = await enviarListado(tokenCooperativa, { estado: "preparado" });
    const invalida = await enviarListado(tokenCooperativa, { estado: "en_camino" });

    expect(respuesta.status).toBe(200);
    expect(respuesta.body.pedidos.map((pedido: { id: number }) => pedido.id)).toEqual([
      pedidoPreparado,
    ]);
    expect(invalida.status).toBe(400);
    expect(invalida.body).toEqual(errorSolicitudInvalida);
  });

  it("devuelve 20 pedidos en la primera página y el restante en la segunda", async () => {
    const productoId = await insertarProducto(cooperativaId, "Producto paginado", "19.99", 25);
    const ids: number[] = [];
    for (let indice = 0; indice < 21; indice += 1) {
      ids.push(await insertarPedidoPrueba(compradorId, cooperativaId, productoId));
    }

    const [primera, segunda] = await Promise.all([
      enviarListado(tokenCooperativa, { pagina: "1" }),
      enviarListado(tokenCooperativa, { pagina: "2" }),
    ]);

    expect(primera.status).toBe(200);
    expect(primera.body).toMatchObject({ pagina: 1, porPagina: 20 });
    expect(primera.body.pedidos).toHaveLength(20);
    expect(primera.body.pedidos.map((pedido: { id: number }) => pedido.id)).toEqual(ids.slice(0, 20));
    expect(segunda.status).toBe(200);
    expect(segunda.body).toMatchObject({ pagina: 2, porPagina: 20 });
    expect(segunda.body.pedidos.map((pedido: { id: number }) => pedido.id)).toEqual(ids.slice(20));
  });

  it.each(["0", "-1", "texto"])("rechaza pagina=%s", async (pagina) => {
    const respuesta = await enviarListado(tokenCooperativa, { pagina });
    expect(respuesta.status).toBe(400);
    expect(respuesta.body).toEqual(errorSolicitudInvalida);
  });

  it("rechaza parámetros desconocidos y requiere autenticación", async () => {
    const [parametroDesconocido, sinToken] = await Promise.all([
      enviarListado(tokenCooperativa, { limite: "10" }),
      enviarListado(null),
    ]);

    expect(parametroDesconocido.status).toBe(400);
    expect(parametroDesconocido.body).toEqual(errorSolicitudInvalida);
    expect(sinToken.status).toBe(401);
    expect(sinToken.body).toEqual({ error: "No autenticado" });
  });
});
