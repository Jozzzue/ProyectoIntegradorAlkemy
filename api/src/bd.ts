import { Pool } from "pg";

const isTestEnvironment = process.env.NODE_ENV === "test";
const databaseUrlName = isTestEnvironment ? "DATABASE_URL_TEST" : "DATABASE_URL";
const connectionString = process.env[databaseUrlName];

if (!connectionString) {
  throw new Error(`${databaseUrlName} es obligatoria para conectar a PostgreSQL.`);
}

if (isTestEnvironment && connectionString === process.env.DATABASE_URL) {
  throw new Error("DATABASE_URL_TEST no puede ser igual a DATABASE_URL.");
}

export const pool = new Pool({ connectionString });
