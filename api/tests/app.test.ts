import request from "supertest";
import { describe, expect, it } from "vitest";
import app from "../src/app";

describe("health endpoint", () => {
  it("returns a successful response", async () => {
    const response = await request(app).get("/health");

    expect(response.status).toBe(200);
    expect(response.body).toEqual({ status: "ok" });
  });
});

describe("CORS para el cliente local", () => {
  it("responde al preflight con el origen, encabezados y métodos permitidos", async () => {
    const response = await request(app)
      .options("/login")
      .set("Origin", "http://localhost:5173")
      .set("Access-Control-Request-Method", "POST");

    expect(response.status).toBe(204);
    expect(response.headers["access-control-allow-origin"]).toBe(
      "http://localhost:5173",
    );
    expect(response.headers["access-control-allow-headers"]).toBe(
      "Content-Type, Authorization",
    );
    expect(response.headers["access-control-allow-methods"]).toBe(
      "GET, POST, PATCH, DELETE, OPTIONS",
    );
  });

  it("no habilita un origen distinto al cliente local", async () => {
    const response = await request(app)
      .get("/health")
      .set("Origin", "https://ejemplo.invalid");

    expect(response.headers["access-control-allow-origin"]).toBeUndefined();
  });
});
