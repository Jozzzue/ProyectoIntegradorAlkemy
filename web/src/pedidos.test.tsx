import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from "@testing-library/react";
import { Provider } from "react-redux";
import { MemoryRouter } from "react-router-dom";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { App } from "./App";
import "./styles.css";
import { crearStore } from "./store";
import { guardarSesion } from "./store/authSlice";
import type { Pedido } from "./store/pedidosSlice";

function respuestaJson(cuerpo: unknown, status = 200): Response {
  return new Response(JSON.stringify(cuerpo), {
    status,
    headers: { "Content-Type": "application/json" },
  });
}

function crearPedido(id: number, estado: Pedido["estado"]): Pedido {
  return {
    id,
    cooperativaId: 42,
    estado,
    total: 1850.5,
    creadoEn: "2026-12-07T18:30:00.000Z",
    items: [
      {
        productoId: id + 100,
        nombre: "Quesillo artesanal",
        cantidad: 2,
        precioUnitario: 925.25,
      },
    ],
    historial: [{ estado, fecha: "2026-12-07T18:30:00.000Z" }],
  };
}

function renderizarBandeja(ruta = "/pedidos") {
  const store = crearStore();
  store.dispatch(
    guardarSesion({
      token: "jwt-cooperativa",
      rol: "cooperativa",
      cooperativaId: 42,
    }),
  );
  const resultado = render(
    <Provider store={store}>
      <MemoryRouter initialEntries={[ruta]}>
        <App />
      </MemoryRouter>
    </Provider>,
  );

  return { ...resultado, store };
}

function buscarTarjeta(id: number): HTMLElement {
  const tarjeta = screen
    .getByRole("heading", { name: `Pedido #${id}` })
    .closest("li");
  if (tarjeta === null) {
    throw new Error(`No se encontró la tarjeta del pedido #${id}.`);
  }
  return tarjeta;
}

beforeEach(() => {
  window.innerWidth = 360;
  window.sessionStorage.clear();
});

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  window.sessionStorage.clear();
});

describe("bandeja de pedidos de cooperativa", () => {
  it("muestra pedidos, detalles y estado actual en un viewport de 360 px", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(
        respuestaJson({
          pagina: 1,
          porPagina: 20,
          pedidos: [
            crearPedido(17, "recibido"),
            crearPedido(18, "preparado"),
            crearPedido(19, "entregado"),
          ],
        }),
      ),
    );
    renderizarBandeja();

    await screen.findByRole("heading", { name: "Pedido #17" });
    expect(screen.getAllByText("Quesillo artesanal")).toHaveLength(3);
    expect(within(buscarTarjeta(17)).getByText("Recibido")).toBeTruthy();
    expect(within(buscarTarjeta(18)).getByText("Preparado")).toBeTruthy();
    expect(within(buscarTarjeta(19)).getByText("Entregado")).toBeTruthy();
    expect(within(buscarTarjeta(17)).getByText("Cantidad: 2")).toBeTruthy();
    expect(within(buscarTarjeta(17)).getByText(/1\.850,50/)).toBeTruthy();
    expect(screen.getAllByText(/7\/12\/26/)).toHaveLength(3);

    const tarjeta = buscarTarjeta(17);
    const filtro = screen.getByLabelText("Filtrar por estado");
    const accion = within(tarjeta).getByRole("button", { name: "Preparar" });

    expect(window.innerWidth).toBe(360);
    expect(getComputedStyle(filtro).fontSize).toBe("16px");
    expect(accion.textContent).toBe("Preparar");
  });

  it("ofrece únicamente la transición siguiente según el estado", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(
        respuestaJson({
          pagina: 1,
          porPagina: 20,
          pedidos: [
            crearPedido(21, "recibido"),
            crearPedido(22, "preparado"),
            crearPedido(23, "entregado"),
          ],
        }),
      ),
    );
    renderizarBandeja();

    await screen.findByRole("heading", { name: "Pedido #21" });
    expect(
      within(buscarTarjeta(21)).getByRole("button", { name: "Preparar" }),
    ).toBeTruthy();
    expect(
      within(buscarTarjeta(21)).queryByRole("button", { name: "Entregar" }),
    ).toBeNull();
    expect(
      within(buscarTarjeta(22)).getByRole("button", { name: "Entregar" }),
    ).toBeTruthy();
    expect(
      within(buscarTarjeta(22)).queryByRole("button", { name: "Preparar" }),
    ).toBeNull();
    expect(within(buscarTarjeta(23)).queryByRole("button")).toBeNull();
  });

  it("envía la siguiente transición y actualiza el estado al recibir 200", async () => {
    const pedidoRecibido = crearPedido(31, "recibido");
    const pedidoPreparado = { ...pedidoRecibido, estado: "preparado" as const };
    let resolver: ((respuesta: Response) => void) | undefined;
    const fetchPedidos = vi
      .fn()
      .mockResolvedValueOnce(
        respuestaJson({ pagina: 1, porPagina: 20, pedidos: [pedidoRecibido] }),
      )
      .mockImplementationOnce(
        () =>
          new Promise<Response>((resolve) => {
            resolver = resolve;
          }),
      );
    vi.stubGlobal("fetch", fetchPedidos);
    const { store } = renderizarBandeja();

    await screen.findByRole("heading", { name: "Pedido #31" });
    fireEvent.click(
      within(buscarTarjeta(31)).getByRole("button", { name: "Preparar" }),
    );
    expect(
      within(buscarTarjeta(31)).getByRole("button", { name: "Actualizando..." }),
    ).toHaveProperty("disabled", true);
    if (resolver === undefined) {
      throw new Error("No se inició el cambio de estado.");
    }
    resolver(respuestaJson(pedidoPreparado));

    expect(
      await within(buscarTarjeta(31)).findByRole("button", { name: "Entregar" }),
    ).toBeTruthy();
    expect(store.getState().pedidos.pedidos[0]?.estado).toBe("preparado");
    expect(fetchPedidos.mock.calls[1]?.[1]?.method).toBe("PATCH");
    expect(JSON.parse(String(fetchPedidos.mock.calls[1]?.[1]?.body))).toEqual({
      estado: "preparado",
    });
  });

  it("muestra el error de la API al fallar el listado", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(
        respuestaJson({ error: "No se pudieron cargar los pedidos." }, 500),
      ),
    );
    renderizarBandeja();

    expect((await screen.findByRole("alert")).textContent).toBe(
      "No se pudieron cargar los pedidos.",
    );
  });

  it("muestra el error de la API al fallar el cambio de estado", async () => {
    vi.stubGlobal(
      "fetch",
      vi
        .fn()
        .mockResolvedValueOnce(
          respuestaJson({
            pagina: 1,
            porPagina: 20,
            pedidos: [crearPedido(41, "recibido")],
          }),
        )
        .mockResolvedValueOnce(
          respuestaJson({ error: "No se pudo preparar el pedido." }, 409),
        ),
    );
    renderizarBandeja();

    await screen.findByRole("heading", { name: "Pedido #41" });
    fireEvent.click(
      within(buscarTarjeta(41)).getByRole("button", { name: "Preparar" }),
    );

    expect((await screen.findByRole("alert")).textContent).toBe(
      "No se pudo preparar el pedido.",
    );
  });

  it("aplica el filtro y pagina con los parámetros del contrato", async () => {
    const fetchPedidos = vi
      .fn()
      .mockResolvedValueOnce(
        respuestaJson({
          pagina: 1,
          porPagina: 20,
          pedidos: Array.from({ length: 20 }, (_, indice) =>
            crearPedido(indice + 1, "recibido"),
          ),
        }),
      )
      .mockResolvedValueOnce(
        respuestaJson({
          pagina: 1,
          porPagina: 20,
          pedidos: Array.from({ length: 20 }, (_, indice) =>
            crearPedido(indice + 30, "preparado"),
          ),
        }),
      )
      .mockResolvedValueOnce(
        respuestaJson({ pagina: 2, porPagina: 20, pedidos: [] }),
      );
    vi.stubGlobal("fetch", fetchPedidos);
    renderizarBandeja();

    await screen.findByRole("heading", { name: "Pedido #1" });
    fireEvent.change(screen.getByLabelText("Filtrar por estado"), {
      target: { value: "preparado" },
    });
    await waitFor(() => expect(fetchPedidos).toHaveBeenCalledTimes(2));
    expect(String(fetchPedidos.mock.calls[1]?.[0])).toContain(
      "/pedidos?pagina=1&estado=preparado",
    );

    fireEvent.click(await screen.findByRole("button", { name: "Siguiente" }));
    await waitFor(() => expect(fetchPedidos).toHaveBeenCalledTimes(3));
    expect(String(fetchPedidos.mock.calls[2]?.[0])).toContain(
      "/pedidos?pagina=2&estado=preparado",
    );
  });

  it("permite alternar entre productos y pedidos desde la navegación de cooperativa", async () => {
    const fetchDatos = vi
      .fn()
      .mockResolvedValueOnce(
        respuestaJson({ pagina: 1, porPagina: 20, pedidos: [crearPedido(51, "recibido")] }),
      )
      .mockResolvedValueOnce(
        respuestaJson({ pagina: 1, porPagina: 20, productos: [] }),
      )
      .mockResolvedValueOnce(
        respuestaJson({ pagina: 1, porPagina: 20, pedidos: [crearPedido(52, "entregado")] }),
      );
    vi.stubGlobal("fetch", fetchDatos);
    renderizarBandeja();

    await screen.findByRole("heading", { name: "Pedido #51" });
    fireEvent.click(screen.getByRole("link", { name: "Productos" }));
    await screen.findByRole("heading", { name: "Mis productos" });
    fireEvent.click(screen.getByRole("link", { name: "Pedidos" }));

    expect(await screen.findByRole("heading", { name: "Pedido #52" })).toBeTruthy();
  });

  it("redirige a login sin sesión y al catálogo si es comprador", async () => {
    cleanup();
    const store = crearStore();
    const sinSesion = render(
      <Provider store={store}>
        <MemoryRouter initialEntries={["/pedidos"]}>
          <App />
        </MemoryRouter>
      </Provider>,
    );
    expect(await screen.findByLabelText("Correo electrónico")).toBeTruthy();
    sinSesion.unmount();

    store.dispatch(
      guardarSesion({
        token: "jwt-comprador",
        rol: "comprador",
        cooperativaId: null,
      }),
    );
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(
        respuestaJson({ pagina: 1, porPagina: 20, productos: [] }),
      ),
    );
    render(
      <Provider store={store}>
        <MemoryRouter initialEntries={["/pedidos"]}>
          <App />
        </MemoryRouter>
      </Provider>,
    );
    expect(await screen.findByRole("heading", { name: "Catálogo" })).toBeTruthy();
  });
});
