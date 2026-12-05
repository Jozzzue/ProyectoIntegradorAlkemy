import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { afterAll, afterEach, beforeAll } from "vitest";
import { pool } from "../src/bd";

const schema = readFileSync(resolve("sql", "schema.sql"), "utf8");

beforeAll(async () => {
  await pool.query(schema);
});

afterEach(async () => {
  await pool.query("TRUNCATE TABLE productos, cooperativas RESTART IDENTITY CASCADE");
});

afterAll(async () => {
  await pool.end();
});
