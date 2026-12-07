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
const errorProductoNoEncontrado = {
  error: "Producto no encontrado o no disponible para esta cooperativa.",
};
const datosProducto = { nombre: "Miel de monte", precio: 1250.5, stock: 12 };

interface ProductoInsertado {
  id: number;
}

interface DatosProductoPrueba {
  nombre: string;
  precio: number;
  stock: number;
}

let hashesUsuarios: HashesUsuariosPrueba;
let cooperativaId: number;
let tokenCooperativa: string;
let tokenComprador: string;

function esObjeto(valor: unknown): valor is Record<string, unknown> {
  return typeof valor === "object" && valor !== null && !Array.isArray(valor);
}

async function crearProductoDePrueba(
  datos: DatosProductoPrueba = datosProducto,
  token = tokenCooperativa,
): Promise<number> {
  const respuesta = await request(app)
    .post("/productos")
    .set("Authorization", `Bearer ${token}`)
    .send(datos);
  const cuerpo: unknown = respuesta.body;

  if (
    respuesta.status !== 201 ||
    !esObjeto(cuerpo) ||
    typeof cuerpo.id !== "number"
  ) {
    throw new Error("No se pudo crear el producto de prueba.");
  }

  return cuerpo.id;
}

async function insertarCooperativa(nombre: string): Promise<number> {
  const resultado = await pool.query<{ id: number }>(
    "INSERT INTO cooperativas (nombre) VALUES ($1) RETURNING id",
    [nombre],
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
  precio: number,
  stock: number,
  activo = true,
): Promise<number> {
  const resultado = await pool.query<ProductoInsertado>(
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

beforeAll(async () => {
  hashesUsuarios = await crearHashesUsuariosPrueba();
});

beforeEach(async () => {
  const usuarios = await insertarUsuariosDePrueba(hashesUsuarios);
  cooperativaId = usuarios.cooperativaId;
  [tokenCooperativa, tokenComprador] = await Promise.all([
    obtenerTokenDePrueba(app, emailCooperativa, contraseñaCooperativa),
    obtenerTokenDePrueba(app, emailComprador, contraseñaComprador),
  ]);
});

describe("POST /productos", () => {
  it("crea un producto usando la cooperativa del token y devuelve precio numérico", async () => {
    const respuesta = await request(app)
      .post("/productos")
      .set("Authorization", `Bearer ${tokenCooperativa}`)
      .send(datosProducto);

    expect(respuesta.status).toBe(201);
    expect(respuesta.body).toEqual({
      id: expect.any(Number),
      nombre: datosProducto.nombre,
      precio: datosProducto.precio,
      stock: datosProducto.stock,
    });
    expect(typeof respuesta.body.precio).toBe("number");

    const guardado = await pool.query<{ cooperativa_id: number }>(
      "SELECT cooperativa_id FROM productos WHERE id = $1",
      [respuesta.body.id],
    );
    expect(guardado.rows[0]?.cooperativa_id).toBe(cooperativaId);
  });

  it.each([
    ["precio cero", { ...datosProducto, precio: 0 }],
    ["precio negativo", { ...datosProducto, precio: -0.01 }],
    ["precio con tres decimales", { ...datosProducto, precio: 1.001 }],
    ["precio sobre el máximo", { ...datosProducto, precio: 100000000 }],
    ["stock negativo", { ...datosProducto, stock: -1 }],
    ["stock decimal", { ...datosProducto, stock: 2.5 }],
    ["stock sobre el máximo", { ...datosProducto, stock: 2147483648 }],
    ["nombre vacío", { ...datosProducto, nombre: "" }],
    ["nombre de solo espacios", { ...datosProducto, nombre: "   " }],
    ["nombre con espacios al borde", { ...datosProducto, nombre: " miel" }],
    ["nombre de 151 caracteres", { ...datosProducto, nombre: "a".repeat(151) }],
  ])("rechaza %s", async (_caso, cuerpo) => {
    const respuesta = await request(app)
      .post("/productos")
      .set("Authorization", `Bearer ${tokenCooperativa}`)
      .send(cuerpo);

    expect(respuesta.status).toBe(400);
    expect(respuesta.body).toEqual(errorSolicitudInvalida);
  });

  it("rechaza la ausencia de cuerpo", async () => {
    const respuesta = await request(app)
      .post("/productos")
      .set("Authorization", `Bearer ${tokenCooperativa}`)
      .set("Content-Type", "application/json")
      .send();

    expect(respuesta.status).toBe(400);
    expect(respuesta.body).toEqual(errorSolicitudInvalida);
  });

  it.each([
    ["cuerpo vacío", {}],
    ["cuerpo no objeto", ["producto"]],
    ["campo desconocido", { ...datosProducto, otro: "valor" }],
    ["cooperativaId en el cuerpo", { ...datosProducto, cooperativaId: 99 }],
  ])("rechaza %s", async (_caso, cuerpo) => {
    const respuesta = await request(app)
      .post("/productos")
      .set("Authorization", `Bearer ${tokenCooperativa}`)
      .send(cuerpo);

    expect(respuesta.status).toBe(400);
    expect(respuesta.body).toEqual(errorSolicitudInvalida);
  });

  it.each([
    ["precio mínimo", { ...datosProducto, precio: 0.01 }],
    ["precio máximo", { ...datosProducto, precio: 99999999.99 }],
    ["stock mínimo", { ...datosProducto, stock: 0 }],
    ["stock máximo", { ...datosProducto, stock: 2147483647 }],
    ["nombre de un carácter", { ...datosProducto, nombre: "x" }],
    ["nombre de 150 caracteres", { ...datosProducto, nombre: "x".repeat(150) }],
  ])("acepta %s", async (_caso, cuerpo) => {
    const respuesta = await request(app)
      .post("/productos")
      .set("Authorization", `Bearer ${tokenCooperativa}`)
      .send(cuerpo);

    expect(respuesta.status).toBe(201);
  });
});

describe("PATCH /productos/:id", () => {
  it("actualiza un producto propio y devuelve el producto actualizado", async () => {
    const id = await crearProductoDePrueba();
    const respuesta = await request(app)
      .patch(`/productos/${id}`)
      .set("Authorization", `Bearer ${tokenCooperativa}`)
      .send({ nombre: "Miel nueva", precio: 99999999.99, stock: 0 });

    expect(respuesta.status).toBe(200);
    expect(respuesta.body).toEqual({
      id,
      nombre: "Miel nueva",
      precio: 99999999.99,
      stock: 0,
    });
    expect(typeof respuesta.body.precio).toBe("number");
  });

  it.each([
    ["precio cero", { precio: 0 }],
    ["precio mínimo negativo", { precio: -0.01 }],
    ["precio con tres decimales", { precio: 1.001 }],
    ["precio sobre el máximo", { precio: 100000000 }],
    ["stock negativo", { stock: -1 }],
    ["stock decimal", { stock: 2.5 }],
    ["stock sobre el máximo", { stock: 2147483648 }],
    ["nombre vacío", { nombre: "" }],
    ["nombre de solo espacios", { nombre: "   " }],
    ["nombre con espacios al borde", { nombre: " miel" }],
    ["nombre de 151 caracteres", { nombre: "a".repeat(151) }],
    ["campo desconocido", { otro: "valor" }],
    ["cooperativaId en el cuerpo", { cooperativaId: 99 }],
    ["cuerpo vacío", {}],
    ["cuerpo no objeto", ["producto"]],
  ])("rechaza %s", async (_caso, cuerpo) => {
    const id = await crearProductoDePrueba();
    const respuesta = await request(app)
      .patch(`/productos/${id}`)
      .set("Authorization", `Bearer ${tokenCooperativa}`)
      .send(cuerpo);

    expect(respuesta.status).toBe(400);
    expect(respuesta.body).toEqual(errorSolicitudInvalida);
  });

  it("rechaza la ausencia de cuerpo", async () => {
    const id = await crearProductoDePrueba();
    const respuesta = await request(app)
      .patch(`/productos/${id}`)
      .set("Authorization", `Bearer ${tokenCooperativa}`)
      .set("Content-Type", "application/json")
      .send();

    expect(respuesta.status).toBe(400);
    expect(respuesta.body).toEqual(errorSolicitudInvalida);
  });

  it.each([
    ["no entero", "1.5"],
    ["cero", "0"],
    ["negativo", "-1"],
    ["mayor al máximo", "2147483648"],
    ["no numérico", "abc"],
  ])("rechaza un id %s", async (_caso, id) => {
    const respuesta = await request(app)
      .patch(`/productos/${id}`)
      .set("Authorization", `Bearer ${tokenCooperativa}`)
      .send({ nombre: "Nuevo nombre" });

    expect(respuesta.status).toBe(400);
    expect(respuesta.body).toEqual(errorSolicitudInvalida);
  });

  it("responde el mismo 404 para un producto inexistente, ajeno o dado de baja", async () => {
    const idAjeno = await insertarProducto(
      await insertarCooperativa("Otra cooperativa"),
      "Producto ajeno",
      10,
      1,
    );
    const idInactivo = await insertarProducto(cooperativaId, "Producto inactivo", 10, 1, false);
    const respuestas = await Promise.all([
      request(app)
        .patch("/productos/2147483647")
        .set("Authorization", `Bearer ${tokenCooperativa}`)
        .send({ nombre: "Cambio" }),
      request(app)
        .patch(`/productos/${idAjeno}`)
        .set("Authorization", `Bearer ${tokenCooperativa}`)
        .send({ nombre: "Cambio" }),
      request(app)
        .patch(`/productos/${idInactivo}`)
        .set("Authorization", `Bearer ${tokenCooperativa}`)
        .send({ nombre: "Cambio" }),
    ]);

    for (const respuesta of respuestas) {
      expect(respuesta.status).toBe(404);
      expect(respuesta.body).toEqual(errorProductoNoEncontrado);
    }
  });
});

describe("DELETE /productos/:id", () => {
  it("da de baja lógicamente un producto propio y responde sin cuerpo", async () => {
    const id = await crearProductoDePrueba();
    const respuesta = await request(app)
      .delete(`/productos/${id}`)
      .set("Authorization", `Bearer ${tokenCooperativa}`);

    expect(respuesta.status).toBe(204);
    expect(respuesta.text).toBe("");

    const producto = await pool.query<{ activo: boolean }>(
      "SELECT activo FROM productos WHERE id = $1",
      [id],
    );
    expect(producto.rows[0]?.activo).toBe(false);
  });

  it("responde el mismo 404 para un producto inexistente, ajeno o dado de baja", async () => {
    const idAjeno = await insertarProducto(
      await insertarCooperativa("Otra cooperativa"),
      "Producto ajeno",
      10,
      1,
    );
    const idInactivo = await insertarProducto(cooperativaId, "Producto inactivo", 10, 1, false);
    const respuestas = await Promise.all([
      request(app)
        .delete("/productos/2147483647")
        .set("Authorization", `Bearer ${tokenCooperativa}`),
      request(app)
        .delete(`/productos/${idAjeno}`)
        .set("Authorization", `Bearer ${tokenCooperativa}`),
      request(app)
        .delete(`/productos/${idInactivo}`)
        .set("Authorization", `Bearer ${tokenCooperativa}`),
    ]);

    for (const respuesta of respuestas) {
      expect(respuesta.status).toBe(404);
      expect(respuesta.body).toEqual(errorProductoNoEncontrado);
    }
  });

  it.each([
    ["no entero", "1.5"],
    ["cero", "0"],
    ["negativo", "-1"],
    ["mayor al máximo", "2147483648"],
    ["no numérico", "abc"],
  ])("responde 400 para un id %s", async (_caso, id) => {
    const respuesta = await request(app)
      .delete(`/productos/${id}`)
      .set("Authorization", `Bearer ${tokenCooperativa}`);

    expect(respuesta.status).toBe(400);
    expect(respuesta.body).toEqual(errorSolicitudInvalida);
  });
});

describe("permisos de escritura de productos", () => {
  it.each(["POST", "PATCH", "DELETE"])("%s responde 401 sin token", async (metodo) => {
    const id = await crearProductoDePrueba();
    const peticion =
      metodo === "POST"
        ? request(app).post("/productos").send(datosProducto)
        : metodo === "PATCH"
          ? request(app).patch(`/productos/${id}`).send({ nombre: "Cambio" })
          : request(app).delete(`/productos/${id}`);
    const respuesta = await peticion;

    expect(respuesta.status).toBe(401);
    expect(respuesta.body).toEqual({ error: "No autenticado" });
  });

  it.each(["POST", "PATCH", "DELETE"])("%s responde 403 para un comprador", async (metodo) => {
    const id = await crearProductoDePrueba();
    const peticion =
      metodo === "POST"
        ? request(app).post("/productos").send(datosProducto)
        : metodo === "PATCH"
          ? request(app).patch(`/productos/${id}`).send({ nombre: "Cambio" })
          : request(app).delete(`/productos/${id}`);
    const respuesta = await peticion.set("Authorization", `Bearer ${tokenComprador}`);

    expect(respuesta.status).toBe(403);
    expect(respuesta.body).toEqual({ error: "Acceso prohibido" });
  });
});

describe("GET /productos", () => {
  it("devuelve 20 productos en la primera página y uno en la segunda, solo activos y ordenados", async () => {
    const idsActivos: number[] = [];
    for (let indice = 1; indice <= 21; indice += 1) {
      idsActivos.push(
        await insertarProducto(cooperativaId, `Producto ${indice}`, 0.01 * indice, indice),
      );
    }
    await insertarProducto(cooperativaId, "Producto inactivo", 10, 1, false);

    const primera = await request(app)
      .get("/productos")
      .query({ cooperativaId })
      .set("Authorization", `Bearer ${tokenComprador}`);
    const segunda = await request(app)
      .get("/productos")
      .query({ cooperativaId, pagina: 2 })
      .set("Authorization", `Bearer ${tokenComprador}`);

    expect(primera.status).toBe(200);
    expect(primera.body).toMatchObject({ pagina: 1, porPagina: 20 });
    expect(primera.body.productos).toHaveLength(20);
    expect(segunda.status).toBe(200);
    expect(segunda.body).toMatchObject({ pagina: 2, porPagina: 20 });
    expect(segunda.body.productos).toHaveLength(1);

    const productos = [...primera.body.productos, ...segunda.body.productos];
    expect(productos.map((producto: { id: number }) => producto.id)).toEqual(idsActivos);
    expect(
      Object.keys(primera.body.productos[0] as Record<string, unknown>).sort(),
    ).toEqual(["id", "nombre", "precio", "stock"]);
    expect(typeof primera.body.productos[0].precio).toBe("number");
    expect(productos.some((producto: { nombre: string }) => producto.nombre === "Producto inactivo"))
      .toBe(false);
  });

  it("devuelve una lista vacía para una cooperativa sin productos o inexistente", async () => {
    const sinProductos = await request(app)
      .get("/productos")
      .query({ cooperativaId })
      .set("Authorization", `Bearer ${tokenCooperativa}`);
    const inexistente = await request(app)
      .get("/productos")
      .query({ cooperativaId: 2147483647 })
      .set("Authorization", `Bearer ${tokenCooperativa}`);

    expect(sinProductos.status).toBe(200);
    expect(sinProductos.body.productos).toEqual([]);
    expect(inexistente.status).toBe(200);
    expect(inexistente.body.productos).toEqual([]);
  });

  it("permite a un comprador consultar el catálogo de otra cooperativa", async () => {
    const otraCooperativaId = await insertarCooperativa("Cooperativa visible al comprador");
    await insertarProducto(otraCooperativaId, "Producto público", 14.25, 3);

    const respuesta = await request(app)
      .get("/productos")
      .query({ cooperativaId: otraCooperativaId })
      .set("Authorization", `Bearer ${tokenComprador}`);

    expect(respuesta.status).toBe(200);
    expect(respuesta.body.productos).toHaveLength(1);
    expect(respuesta.body.productos[0]).toMatchObject({
      nombre: "Producto público",
      precio: 14.25,
    });
  });

  it("acepta una página entera alta y responde con lista vacía", async () => {
    const respuesta = await request(app)
      .get("/productos")
      .query({ cooperativaId, pagina: 2147483648 })
      .set("Authorization", `Bearer ${tokenCooperativa}`);

    expect(respuesta.status).toBe(200);
    expect(respuesta.body).toEqual({
      pagina: 2147483648,
      porPagina: 20,
      productos: [],
    });
  });

  it("requiere una sesión válida para consultar el catálogo", async () => {
    const respuesta = await request(app).get("/productos").query({ cooperativaId });

    expect(respuesta.status).toBe(401);
    expect(respuesta.body).toEqual({ error: "No autenticado" });
  });

  it.each([
    ["ausente", ""],
    ["vacío", "?cooperativaId="],
    ["no entero", "?cooperativaId=1.5"],
    ["cero", "?cooperativaId=0"],
    ["negativo", "?cooperativaId=-1"],
    ["mayor al máximo", "?cooperativaId=2147483648"],
    ["no numérico", "?cooperativaId=abc"],
  ])("responde 400 cuando cooperativaId es %s", async (_caso, query) => {
    const respuesta = await request(app)
      .get(`/productos${query}`)
      .set("Authorization", `Bearer ${tokenCooperativa}`);

    expect(respuesta.status).toBe(400);
    expect(respuesta.body).toEqual(errorSolicitudInvalida);
  });

  it.each([
    ["vacía", ""],
    ["no entera", "1.5"],
    ["cero", "0"],
    ["negativa", "-1"],
    ["no numérica", "abc"],
  ])("responde 400 cuando pagina es %s", async (_caso, pagina) => {
    const respuesta = await request(app)
      .get("/productos")
      .query({ cooperativaId, pagina })
      .set("Authorization", `Bearer ${tokenCooperativa}`);

    expect(respuesta.status).toBe(400);
    expect(respuesta.body).toEqual(errorSolicitudInvalida);
  });
});
