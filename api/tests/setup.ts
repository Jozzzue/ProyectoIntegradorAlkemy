import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { afterAll, afterEach, beforeAll } from "vitest";
import { pool } from "../src/bd";

process.env.JWT_SECRET = "test-jwt-secret-not-for-production-32-characters";

const schema = readFileSync(resolve("sql", "schema.sql"), "utf8");

beforeAll(async () => {
  await pool.query(schema);
});

afterEach(async () => {
  await pool.query(
    "TRUNCATE TABLE pedido_items, pedido_historial, pedidos, productos, usuarios, cooperativas RESTART IDENTITY CASCADE",
  );
});

afterAll(async () => {
  await pool.end();
});
