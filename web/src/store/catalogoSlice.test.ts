import { afterEach, describe, expect, it, vi } from "vitest";
import { crearStore } from "../store";
import { listarProductos } from "./catalogoSlice";

function respuestaJson(cuerpo: unknown): Response {
  return new Response(JSON.stringify(cuerpo), {
    status: 200,
    headers: { "Content-Type": "application/json" },
  });
}

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("catalogoSlice", () => {
  it("representa la carga y guarda los productos cuando listarProductos se cumple", async () => {
    let resolver: ((respuesta: Response) => void) | undefined;
    vi.stubGlobal(
      "fetch",
      vi.fn(
        () =>
          new Promise<Response>((resolve) => {
            resolver = resolve;
          }),
      ),
    );
    const store = crearStore();
    const solicitud = store.dispatch(
      listarProductos({ cooperativaId: 2, pagina: 1 }),
    );

    expect(store.getState().catalogo.cargando).toBe(true);
    expect(store.getState().catalogo.error).toBeNull();
    if (resolver === undefined) {
      throw new Error("No se inició la solicitud de productos.");
    }

    resolver(
      respuestaJson({
        pagina: 1,
        porPagina: 20,
        productos: [{ id: 8, nombre: "Miel", precio: 1200, stock: 5 }],
      }),
    );
    const resultado = await solicitud;

    expect(listarProductos.fulfilled.match(resultado)).toBe(true);
    expect(store.getState().catalogo).toMatchObject({
      cargando: false,
      pagina: 1,
      productos: [{ id: 8, nombre: "Miel", precio: 1200, stock: 5 }],
    });
  });

  it("conserva el error de la API cuando listarProductos se rechaza", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(
        new Response(JSON.stringify({ error: "No se pudo listar." }), {
          status: 500,
          headers: { "Content-Type": "application/json" },
        }),
      ),
    );
    const store = crearStore();

    const resultado = await store.dispatch(
      listarProductos({ cooperativaId: 1, pagina: 1 }),
    );

    expect(listarProductos.rejected.match(resultado)).toBe(true);
    expect(store.getState().catalogo).toMatchObject({
      cargando: false,
      error: "No se pudo listar.",
    });
  });
});
