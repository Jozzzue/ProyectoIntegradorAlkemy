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

type EstadoPedidoPrueba = "recibido" | "preparado" | "entregado";

interface ItemPedidoPrueba {
  productoId: number;
  cantidad: number;
  precioUnitario: number;
}

interface FilaConId {
  id: number;
}

let hashesUsuarios: HashesUsuariosPrueba;
let cooperativaId: number;
let compradorId: number;
let tokenCooperativa: string;
let tokenComprador: string;

async function insertarCooperativa(nombre: string): Promise<number> {
  const resultado = await pool.query<FilaConId>(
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
): Promise<number> {
  const resultado = await pool.query<FilaConId>(
    `INSERT INTO productos (cooperativa_id, nombre, precio, stock)
     VALUES ($1, $2, $3, 0)
     RETURNING id`,
    [idCooperativa, nombre, precio],
  );
  const id = resultado.rows[0]?.id;

  if (id === undefined) {
    throw new Error("No se pudo crear el producto de prueba.");
  }

  return id;
}

async function insertarPedido(
  idCooperativa: number,
  estado: EstadoPedidoPrueba,
  items: ItemPedidoPrueba[],
  fechaEntrega = new Date("2026-10-15T12:00:00Z"),
): Promise<number> {
  const total = items.reduce((suma, item) => suma + item.cantidad * item.precioUnitario, 0);
  const resultado = await pool.query<FilaConId>(
    `INSERT INTO pedidos (comprador_id, cooperativa_id, estado, total)
     VALUES ($1, $2, $3, $4)
     RETURNING id`,
    [compradorId, idCooperativa, estado, total],
  );
  const pedidoId = resultado.rows[0]?.id;

  if (pedidoId === undefined) {
    throw new Error("No se pudo crear el pedido de prueba.");
  }

  for (const item of items) {
    await pool.query(
      `INSERT INTO pedido_items (pedido_id, producto_id, cantidad, precio_unitario)
       VALUES ($1, $2, $3, $4)`,
      [pedidoId, item.productoId, item.cantidad, item.precioUnitario],
    );
  }

  const estadosHistorial: EstadoPedidoPrueba[] =
    estado === "entregado"
      ? ["recibido", "preparado", "entregado"]
      : estado === "preparado"
        ? ["recibido", "preparado"]
        : ["recibido"];
  for (const estadoHistorial of estadosHistorial) {
    const fecha =
      estadoHistorial === "entregado" ? fechaEntrega : new Date("2026-10-01T12:00:00Z");
    await pool.query(
      `INSERT INTO pedido_historial (pedido_id, estado, fecha)
       VALUES ($1, $2, $3)`,
      [pedidoId, estadoHistorial, fecha],
    );
  }

  return pedidoId;
}

beforeAll(async () => {
  hashesUsuarios = await crearHashesUsuariosPrueba();
});

beforeEach(async () => {
  const usuarios = await insertarUsuariosDePrueba(hashesUsuarios);
  cooperativaId = usuarios.cooperativaId;
  compradorId = usuarios.usuarioCompradorId;
  [tokenCooperativa, tokenComprador] = await Promise.all([
    obtenerTokenDePrueba(app, emailCooperativa, contraseñaCooperativa),
    obtenerTokenDePrueba(app, emailComprador, contraseñaComprador),
  ]);
});

describe("GET /ventas", () => {
  it("devuelve una lista vacía si la cooperativa no tiene pedidos entregados", async () => {
    const respuesta = await request(app)
      .get("/ventas")
      .set("Authorization", `Bearer ${tokenCooperativa}`);

    expect(respuesta.status).toBe(200);
    expect(respuesta.body).toEqual({ ventas: [] });
  });

  it("excluye pedidos recibidos y preparados", async () => {
    const productoId = await insertarProducto(cooperativaId, "Miel", 12);
    await insertarPedido(cooperativaId, "recibido", [
      { productoId, cantidad: 2, precioUnitario: 12 },
    ]);
    await insertarPedido(cooperativaId, "preparado", [
      { productoId, cantidad: 3, precioUnitario: 12 },
    ]);

    const respuesta = await request(app)
      .get("/ventas")
      .set("Authorization", `Bearer ${tokenCooperativa}`);

    expect(respuesta.status).toBe(200);
    expect(respuesta.body).toEqual({ ventas: [] });
  });

  it("agrupa unidades e importe históricos e incluye productos dados de baja", async () => {
    const productoId = await insertarProducto(cooperativaId, "Miel", 5);
    await insertarPedido(cooperativaId, "entregado", [
      { productoId, cantidad: 2, precioUnitario: 6.25 },
    ]);
    await insertarPedido(cooperativaId, "entregado", [
      { productoId, cantidad: 3, precioUnitario: 8 },
    ]);
    await pool.query("UPDATE productos SET precio = $2, activo = false WHERE id = $1", [
      productoId,
      100,
    ]);

    const respuesta = await request(app)
      .get("/ventas")
      .set("Authorization", `Bearer ${tokenCooperativa}`);

    expect(respuesta.status).toBe(200);
    expect(respuesta.body).toEqual({
      ventas: [
        {
          mes: "2026-10",
          productoId,
          nombre: "Miel",
          unidades: 5,
          importe: 36.5,
        },
      ],
    });
    expect(typeof respuesta.body.ventas[0].unidades).toBe("number");
    expect(typeof respuesta.body.ventas[0].importe).toBe("number");
  });

  it("separa meses según el límite de mes de America/Argentina/Jujuy", async () => {
    const productoId = await insertarProducto(cooperativaId, "Queso", 10);
    await insertarPedido(
      cooperativaId,
      "entregado",
      [{ productoId, cantidad: 2, precioUnitario: 10 }],
      new Date("2026-11-01T02:30:00Z"),
    );
    await insertarPedido(
      cooperativaId,
      "entregado",
      [{ productoId, cantidad: 3, precioUnitario: 10 }],
      new Date("2026-11-01T03:30:00Z"),
    );

    const respuesta = await request(app)
      .get("/ventas")
      .set("Authorization", `Bearer ${tokenCooperativa}`);

    expect(respuesta.status).toBe(200);
    expect(respuesta.body.ventas).toEqual([
      { mes: "2026-11", productoId, nombre: "Queso", unidades: 3, importe: 30 },
      { mes: "2026-10", productoId, nombre: "Queso", unidades: 2, importe: 20 },
    ]);
  });

  it("no incluye ventas de otra cooperativa", async () => {
    const productoPropioId = await insertarProducto(cooperativaId, "Producto propio", 10);
    await insertarPedido(cooperativaId, "entregado", [
      { productoId: productoPropioId, cantidad: 1, precioUnitario: 10 },
    ]);

    const otraCooperativaId = await insertarCooperativa("Otra cooperativa");
    const productoAjenoId = await insertarProducto(otraCooperativaId, "Producto ajeno", 20);
    await insertarPedido(otraCooperativaId, "entregado", [
      { productoId: productoAjenoId, cantidad: 4, precioUnitario: 20 },
    ]);

    const respuesta = await request(app)
      .get("/ventas")
      .set("Authorization", `Bearer ${tokenCooperativa}`);

    expect(respuesta.status).toBe(200);
    expect(respuesta.body.ventas).toEqual([
      {
        mes: "2026-10",
        productoId: productoPropioId,
        nombre: "Producto propio",
        unidades: 1,
        importe: 10,
      },
    ]);
  });

  it("rechaza parámetros de consulta no admitidos", async () => {
    const respuesta = await request(app)
      .get("/ventas")
      .query({ pagina: 1 })
      .set("Authorization", `Bearer ${tokenCooperativa}`);

    expect(respuesta.status).toBe(400);
    expect(respuesta.body).toEqual({ error: "Solicitud inválida" });
  });

  it("responde 401 sin token", async () => {
    const respuesta = await request(app).get("/ventas");

    expect(respuesta.status).toBe(401);
    expect(respuesta.body).toEqual({ error: "No autenticado" });
  });

  it("responde 403 para un comprador", async () => {
    const respuesta = await request(app)
      .get("/ventas")
      .set("Authorization", `Bearer ${tokenComprador}`);

    expect(respuesta.status).toBe(403);
    expect(respuesta.body).toEqual({ error: "Acceso prohibido" });
  });
});
