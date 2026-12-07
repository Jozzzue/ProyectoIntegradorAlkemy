import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { Provider } from "react-redux";
import { MemoryRouter } from "react-router-dom";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { App } from "./App";
import "./styles.css";
import { crearStore } from "./store";
import { guardarSesion } from "./store/authSlice";
import type { Venta } from "./store/ventasSlice";

function respuestaJson(cuerpo: unknown, status = 200): Response {
  return new Response(JSON.stringify(cuerpo), {
    status,
    headers: { "Content-Type": "application/json" },
  });
}

function renderizarRuta(
  ruta: string,
  rol: "comprador" | "cooperativa" | null = "cooperativa",
) {
  const store = crearStore();
  if (rol !== null) {
    store.dispatch(
      guardarSesion({
        token: `jwt-${rol}`,
        rol,
        cooperativaId: rol === "cooperativa" ? 42 : null,
      }),
    );
  }

  const resultado = render(
    <Provider store={store}>
      <MemoryRouter initialEntries={[ruta]}>
        <App />
      </MemoryRouter>
    </Provider>,
  );

  return { ...resultado, store };
}

const ventasEjemplo: Venta[] = [
  {
    mes: "2026-12",
    productoId: 7,
    nombre: "Yerba orgánica",
    unidades: 3,
    importe: 4500.75,
  },
  {
    mes: "2026-11",
    productoId: 7,
    nombre: "Yerba orgánica",
    unidades: 2,
    importe: 3001,
  },
  {
    mes: "2026-11",
    productoId: 9,
    nombre: "Miel de montaña",
    unidades: 1,
    importe: 2500,
  },
];

beforeEach(() => {
  window.innerWidth = 360;
  window.sessionStorage.clear();
});

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  window.sessionStorage.clear();
});

describe("panel de ventas de cooperativa", () => {
  it("muestra ventas por producto y mes, totaliza el filtro y se lee a 360 px", async () => {
    const fetchVentas = vi
      .fn()
      .mockResolvedValue(respuestaJson({ ventas: ventasEjemplo }));
    vi.stubGlobal("fetch", fetchVentas);
    renderizarRuta("/ventas");

    const lista = await screen.findByRole("list", {
      name: "Ventas por producto y mes",
    });
    expect(within(lista).getAllByRole("listitem")).toHaveLength(3);
    expect(within(lista).getAllByRole("heading", { name: "Yerba orgánica" })).toHaveLength(
      2,
    );
    expect(within(lista).getByText("Miel de montaña")).toBeTruthy();
    expect(within(lista).getByText("diciembre de 2026")).toBeTruthy();
    const unidades = within(lista).getAllByText("Unidades vendidas");
    expect(unidades[0]?.parentElement?.textContent).toBe("Unidades vendidas3");
    expect(within(lista).getByText(/4\.500,75/)).toBeTruthy();
    expect(screen.getByText(/10\.001,75/).parentElement?.textContent).toContain(
      "Total recaudado:",
    );

    const filtro = screen.getByLabelText("Filtrar por mes");
    fireEvent.change(filtro, { target: { value: "2026-11" } });
    expect(within(lista).getAllByRole("listitem")).toHaveLength(2);
    expect(within(lista).queryByText("diciembre de 2026")).toBeNull();
    expect(screen.getByText(/5\.501,00/).parentElement?.textContent).toContain(
      "Total recaudado:",
    );

    expect(window.innerWidth).toBe(360);
    expect(String(fetchVentas.mock.calls[0]?.[0])).toContain("/ventas");
  });

  it("muestra un indicador mientras espera la respuesta", async () => {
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
    renderizarRuta("/ventas");

    expect(screen.getByRole("status").textContent).toBe("Cargando ventas...");
    if (resolver === undefined) {
      throw new Error("No se inició la consulta de ventas.");
    }
    resolver(respuestaJson({ ventas: ventasEjemplo }));
    expect(await screen.findAllByText("Yerba orgánica")).toHaveLength(2);
  });

  it("muestra el error de la API con role alert", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(
        respuestaJson({ error: "No se pudieron cargar las ventas." }, 500),
      ),
    );
    renderizarRuta("/ventas");

    expect((await screen.findByRole("alert")).textContent).toBe(
      "No se pudieron cargar las ventas.",
    );
  });

  it("muestra exactamente el estado vacío si no hay ventas", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(respuestaJson({ ventas: [] })),
    );
    renderizarRuta("/ventas");

    expect(await screen.findByText("Todavía no hay ventas")).toBeTruthy();
  });

  it("ofrece la pestaña Ventas junto a Productos y Pedidos", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(respuestaJson({ ventas: [] })),
    );
    renderizarRuta("/ventas");

    const navegacion = screen.getByRole("navigation", {
      name: "Navegación de cooperativa",
    });
    expect(within(navegacion).getByRole("link", { name: "Productos" })).toBeTruthy();
    expect(within(navegacion).getByRole("link", { name: "Pedidos" })).toBeTruthy();
    expect(
      within(navegacion).getByRole("link", { name: "Ventas" }).getAttribute("href"),
    ).toBe("/ventas");
  });

  it("redirige a login sin sesión y al catálogo si la sesión es de comprador", async () => {
    const fetchDatos = vi
      .fn()
      .mockResolvedValue(respuestaJson({ pagina: 1, porPagina: 20, productos: [] }));
    vi.stubGlobal("fetch", fetchDatos);

    const sinSesion = renderizarRuta("/ventas", null);
    expect(await screen.findByLabelText("Correo electrónico")).toBeTruthy();
    expect(fetchDatos).not.toHaveBeenCalled();
    sinSesion.unmount();

    cleanup();
    renderizarRuta("/ventas", "comprador");
    expect(await screen.findByRole("heading", { name: "Catálogo" })).toBeTruthy();
    expect(await screen.findByLabelText("Cooperativa")).toBeTruthy();
    expect(fetchDatos).toHaveBeenCalledTimes(1);
    expect(String(fetchDatos.mock.calls[0]?.[0])).toContain("/productos?");
  });
});
