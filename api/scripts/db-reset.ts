import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { Pool } from "pg";

function getLocalDatabaseUrl(): string {
  const connectionString = process.env.DATABASE_URL;

  if (!connectionString) {
    throw new Error("DATABASE_URL es obligatoria para ejecutar db:reset.");
  }

  let hostname: string;
  try {
    hostname = new URL(connectionString).hostname;
  } catch {
    throw new Error("DATABASE_URL debe ser una URL PostgreSQL válida.");
  }

  if (hostname !== "localhost") {
    throw new Error("db:reset solo puede ejecutarse si DATABASE_URL usa el host localhost.");
  }

  return connectionString;
}

async function resetDatabase(): Promise<void> {
  const pool = new Pool({ connectionString: getLocalDatabaseUrl() });

  try {
    const schema = readFileSync(resolve("sql", "schema.sql"), "utf8");
    await pool.query(schema);
    console.log("Esquema y datos de ejemplo recreados.");
  } finally {
    await pool.end();
  }
}

void resetDatabase().catch((error: unknown) => {
  console.error(error);
  process.exitCode = 1;
});
