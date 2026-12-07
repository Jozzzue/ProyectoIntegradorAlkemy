import { afterEach, describe, expect, it, vi } from "vitest";
import { solicitar } from "./cliente";
import { cerrarSesion, guardarSesion } from "../store/authSlice";
import { store } from "../store";

afterEach(() => {
  store.dispatch(cerrarSesion());
  vi.unstubAllGlobals();
});

describe("cliente HTTP", () => {
  it("adjunta el token actual de Redux como bearer", async () => {
    store.dispatch(
      guardarSesion({
        token: "token-prueba",
        rol: "comprador",
        cooperativaId: null,
      }),
    );
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(
        new Response(JSON.stringify({ correcto: true }), { status: 200 }),
      ),
    );

    await solicitar<{ correcto: boolean }>("/privado");

    const [url, opciones] = vi.mocked(fetch).mock.calls[0];
    expect(url).toBe("http://localhost:3000/privado");
    expect(new Headers(opciones?.headers).get("Authorization")).toBe(
      "Bearer token-prueba",
    );
  });

  it("lanza exactamente el error devuelto por la API", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(
        new Response(JSON.stringify({ error: "Credenciales inválidas" }), {
          status: 401,
        }),
      ),
    );

    await expect(solicitar("/login")).rejects.toThrow(
      "Credenciales inválidas",
    );
  });

  it("acepta una respuesta 204 sin intentar leer un cuerpo JSON", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(new Response(null, { status: 204 })));

    await expect(
      solicitar<void>("/productos/1", { method: "DELETE" }),
    ).resolves.toBeUndefined();
  });

  it("explica cuando falla la conexión", async () => {
    vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new TypeError("offline")));

    await expect(solicitar("/login")).rejects.toThrow(
      "No se pudo conectar con el servidor.",
    );
  });
});
