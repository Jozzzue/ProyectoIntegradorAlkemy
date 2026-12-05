import { describe, expect, it } from "vitest";
import { pool } from "../src/bd";

describe("conexión a PostgreSQL", () => {
  it("permite ejecutar una consulta", async () => {
    const result = await pool.query<{ conectado: number }>("SELECT 1 AS conectado");

    expect(result.rows[0]?.conectado).toBe(1);
  });
});
