import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react";
import { Provider } from "react-redux";
import { MemoryRouter } from "react-router-dom";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { App } from "./App";
import "./styles.css";
import { crearStore, type AppStore } from "./store";
import { guardarSesion } from "./store/authSlice";

function respuestaJson(cuerpo: unknown, status = 200): Response {
  return new Response(JSON.stringify(cuerpo), {
    status,
    headers: { "Content-Type": "application/json" },
  });
}

function renderizarRuta(ruta: string, preparar?: (store: AppStore) => void) {
  const store = crearStore();
  preparar?.(store);
  const resultado = render(
    <Provider store={store}>
      <MemoryRouter initialEntries={[ruta]}>
        <App />
      </MemoryRouter>
    </Provider>,
  );

  return { ...resultado, store };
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

describe("inicio de sesión y rutas por rol", () => {
  it("muestra un formulario accesible en un viewport de 360 px", () => {
    renderizarRuta("/login");

    expect(window.innerWidth).toBe(360);
    expect(screen.getByLabelText("Correo electrónico")).toHaveProperty(
      "type",
      "email",
    );
    expect(screen.getByLabelText("Correo electrónico")).toHaveProperty(
      "required",
      true,
    );
    expect(screen.getByLabelText("Contraseña")).toHaveProperty(
      "type",
      "password",
    );
    expect(screen.getByLabelText("Contraseña")).toHaveProperty(
      "required",
      true,
    );
    expect(screen.getByRole("button", { name: "Ingresar" })).toBeTruthy();
  });

  it("guarda la sesión de comprador y navega al catálogo", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(
        respuestaJson({
          token: "jwt-comprador",
          rol: "comprador",
          cooperativaId: null,
        }),
      ),
    );
    const { store } = renderizarRuta("/login");

    fireEvent.change(screen.getByLabelText("Correo electrónico"), {
      target: { value: "comprador@ejemplo.com" },
    });
    fireEvent.change(screen.getByLabelText("Contraseña"), {
      target: { value: "secreto" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Ingresar" }));

    expect(await screen.findByRole("heading", { name: "Catálogo" })).toBeTruthy();
    expect(store.getState().auth).toEqual({
      token: "jwt-comprador",
      rol: "comprador",
      cooperativaId: null,
    });
    await waitFor(() => {
      expect(window.sessionStorage.getItem("sesion")).toContain("jwt-comprador");
    });
  });

  describe("catálogo de productos", () => {
    it("muestra precios en pesos, stock disponible y el estado Sin stock en 360 px", async () => {
      window.innerWidth = 360;
      vi.stubGlobal(
        "fetch",
        vi.fn().mockResolvedValue(
          respuestaJson({
            pagina: 1,
            porPagina: 20,
            productos: [
              { id: 1, nombre: "Yerba orgánica", precio: 1500, stock: 12 },
              { id: 2, nombre: "Miel de montaña", precio: 2750.5, stock: 0 },
            ],
          }),
        ),
      );
      renderizarRuta("/catalogo", (nuevoStore) =>
        nuevoStore.dispatch(
          guardarSesion({
            token: "jwt-comprador",
            rol: "comprador",
            cooperativaId: null,
          }),
        ),
      );

      expect(await screen.findByText("Yerba orgánica")).toBeTruthy();
      expect(screen.getByText("Miel de montaña")).toBeTruthy();
      expect(screen.getByText("Stock: 12")).toBeTruthy();
      expect(screen.getByText("Sin stock", { selector: ".stock-producto" })).toBeTruthy();
      expect(screen.getByText(/1\.500,00/)).toBeTruthy();
      expect(window.innerWidth).toBe(360);
      expect(getComputedStyle(screen.getByLabelText("Cooperativa")).fontSize).toBe(
        "16px",
      );
    });

    it("carga la cooperativa seleccionada y permite ingresar otro ID", async () => {
      const fetchCatalogos = vi.fn().mockResolvedValue(
        respuestaJson({ pagina: 1, porPagina: 20, productos: [] }),
      );
      vi.stubGlobal("fetch", fetchCatalogos);
      renderizarRuta("/catalogo", (nuevoStore) =>
        nuevoStore.dispatch(
          guardarSesion({
            token: "jwt-comprador",
            rol: "comprador",
            cooperativaId: null,
          }),
        ),
      );

      await waitFor(() => expect(fetchCatalogos).toHaveBeenCalledTimes(1));
      expect(String(fetchCatalogos.mock.calls[0]?.[0])).toContain(
        "cooperativaId=1",
      );
      fireEvent.change(screen.getByLabelText("Cooperativa"), {
        target: { value: "2" },
      });
      await waitFor(() => expect(fetchCatalogos).toHaveBeenCalledTimes(2));
      expect(String(fetchCatalogos.mock.calls[1]?.[0])).toContain(
        "cooperativaId=2",
      );

      fireEvent.change(screen.getByLabelText("Cooperativa"), {
        target: { value: "otra" },
      });
      fireEvent.change(screen.getByLabelText("ID de cooperativa"), {
        target: { value: "42" },
      });
      fireEvent.click(screen.getByRole("button", { name: "Ver catálogo" }));

      await waitFor(() => expect(fetchCatalogos).toHaveBeenCalledTimes(3));
      expect(String(fetchCatalogos.mock.calls[2]?.[0])).toContain(
        "cooperativaId=42",
      );
    });

    it("agrega y quita productos, actualiza el total y respeta el stock visible", async () => {
      vi.stubGlobal(
        "fetch",
        vi.fn().mockResolvedValue(
          respuestaJson({
            pagina: 1,
            porPagina: 20,
            productos: [
              { id: 21, nombre: "Mermelada", precio: 1250, stock: 2 },
              { id: 22, nombre: "Miel", precio: 900, stock: 0 },
            ],
          }),
        ),
      );
      const { store } = renderizarRuta("/catalogo", (nuevoStore) =>
        nuevoStore.dispatch(
          guardarSesion({
            token: "jwt-comprador",
            rol: "comprador",
            cooperativaId: null,
          }),
        ),
      );

      fireEvent.click(
        await screen.findByRole("button", {
          name: "Agregar Mermelada al carrito",
        }),
      );
      expect(screen.getByText("Total:")).toBeTruthy();
      expect(
        screen.getByText(/1\.250,00/, { selector: ".total-carrito strong" }),
      ).toBeTruthy();
      expect(
        screen.getByRole("button", {
          name: "Agregar Miel al carrito",
        }),
      ).toHaveProperty("disabled", true);

      fireEvent.click(
        screen.getByRole("button", { name: "Agregar una unidad de Mermelada" }),
      );
      expect(
        screen.getByText(/2\.500,00/, { selector: ".total-carrito strong" }),
      ).toBeTruthy();
      expect(
        screen.getByRole("button", {
          name: "Agregar una unidad de Mermelada",
        }),
      ).toHaveProperty("disabled", true);
      expect(store.getState().carrito).toMatchObject({
        cooperativaId: 1,
        items: [{ productoId: 21, cantidad: 2, stock: 2 }],
      });

      fireEvent.click(
        screen.getByRole("button", { name: "Quitar Mermelada del carrito" }),
      );
      expect(store.getState().carrito).toMatchObject({
        cooperativaId: null,
        items: [],
      });
      expect(screen.getByRole("button", { name: "Confirmar pedido" })).toHaveProperty(
        "disabled",
        true,
      );
    });

    it("pide confirmación antes de reemplazar artículos de otra cooperativa", async () => {
      const fetchCatalogos = vi
        .fn()
        .mockResolvedValueOnce(
          respuestaJson({
            pagina: 1,
            porPagina: 20,
            productos: [{ id: 31, nombre: "Té", precio: 700, stock: 3 }],
          }),
        )
        .mockResolvedValueOnce(
          respuestaJson({
            pagina: 1,
            porPagina: 20,
            productos: [{ id: 32, nombre: "Quesillo", precio: 1500, stock: 4 }],
          }),
        );
      vi.stubGlobal("fetch", fetchCatalogos);
      const { store } = renderizarRuta("/catalogo", (nuevoStore) =>
        nuevoStore.dispatch(
          guardarSesion({
            token: "jwt-comprador",
            rol: "comprador",
            cooperativaId: null,
          }),
        ),
      );

      fireEvent.click(
        await screen.findByRole("button", { name: "Agregar Té al carrito" }),
      );
      fireEvent.change(screen.getByLabelText("Cooperativa"), {
        target: { value: "2" },
      });
      fireEvent.click(
        await screen.findByRole("button", { name: "Agregar Quesillo al carrito" }),
      );
      expect(screen.getByRole("alertdialog").textContent).toContain(
        "se vaciará el carrito actual",
      );
      fireEvent.click(screen.getByRole("button", { name: "Mantener carrito" }));
      expect(store.getState().carrito.items).toMatchObject([
        { productoId: 31, nombre: "Té" },
      ]);

      fireEvent.click(
        screen.getByRole("button", { name: "Agregar Quesillo al carrito" }),
      );
      fireEvent.click(screen.getByRole("button", { name: "Vaciar y agregar" }));
      expect(store.getState().carrito).toMatchObject({
        cooperativaId: 2,
        items: [{ productoId: 32, nombre: "Quesillo", cantidad: 1 }],
      });
    });

    it("conserva el carrito y explica el conflicto de stock 409", async () => {
      const fetchPedido = vi
        .fn()
        .mockResolvedValueOnce(
          respuestaJson({
            pagina: 1,
            porPagina: 20,
            productos: [{ id: 41, nombre: "Harina", precio: 800, stock: 4 }],
          }),
        )
        .mockResolvedValueOnce(
          respuestaJson({ error: "La cantidad solicitada supera el stock." }, 409),
        );
      vi.stubGlobal("fetch", fetchPedido);
      const { store } = renderizarRuta("/catalogo", (nuevoStore) =>
        nuevoStore.dispatch(
          guardarSesion({
            token: "jwt-comprador",
            rol: "comprador",
            cooperativaId: null,
          }),
        ),
      );

      fireEvent.click(
        await screen.findByRole("button", { name: "Agregar Harina al carrito" }),
      );
      fireEvent.click(screen.getByRole("button", { name: "Confirmar pedido" }));

      expect((await screen.findByRole("alert")).textContent).toContain(
        "El stock disponible cambió.",
      );
      expect(store.getState().carrito).toMatchObject({
        estadoEnvio: "error",
        cooperativaId: 1,
        items: [{ productoId: 41, cantidad: 1, stock: 4 }],
      });
      expect(JSON.parse(String(fetchPedido.mock.calls[1]?.[1]?.body))).toEqual({
        cooperativaId: 1,
        items: [{ productoId: 41, cantidad: 1 }],
      });
    });

    it("muestra el número del pedido 201, vacía el carrito y actualiza el catálogo", async () => {
      let resolverPedido: ((respuesta: Response) => void) | undefined;
      const fetchPedido = vi
        .fn()
        .mockResolvedValueOnce(
          respuestaJson({
            pagina: 1,
            porPagina: 20,
            productos: [{ id: 51, nombre: "Café", precio: 2400, stock: 5 }],
          }),
        )
        .mockImplementationOnce(
          () =>
            new Promise<Response>((resolve) => {
              resolverPedido = resolve;
            }),
        )
        .mockResolvedValueOnce(
          respuestaJson({
            pagina: 1,
            porPagina: 20,
            productos: [{ id: 51, nombre: "Café", precio: 2400, stock: 4 }],
          }),
        )
        .mockResolvedValueOnce(
          respuestaJson({ pagina: 1, porPagina: 20, productos: [] }),
        );
      vi.stubGlobal("fetch", fetchPedido);
      const { store } = renderizarRuta("/catalogo", (nuevoStore) =>
        nuevoStore.dispatch(
          guardarSesion({
            token: "jwt-comprador",
            rol: "comprador",
            cooperativaId: null,
          }),
        ),
      );

      fireEvent.click(
        await screen.findByRole("button", { name: "Agregar Café al carrito" }),
      );
      const botonConfirmar = screen.getByRole("button", {
        name: "Confirmar pedido",
      });
      fireEvent.click(botonConfirmar);

      const botonEnviando = screen.getByRole("button", {
        name: "Enviando pedido...",
      });
      expect(botonEnviando).toHaveProperty("disabled", true);
      expect(
        screen.getByRole("button", { name: "Quitar Café del carrito" }),
      ).toHaveProperty("disabled", true);
      if (resolverPedido === undefined) {
        throw new Error("No se inició el envío del pedido.");
      }
      resolverPedido(
        respuestaJson(
          {
            id: 87,
            cooperativaId: 1,
            estado: "recibido",
            total: 2400,
            creadoEn: "2026-12-07T12:00:00.000Z",
            items: [
              {
                productoId: 51,
                nombre: "Café",
                cantidad: 1,
                precioUnitario: 2400,
              },
            ],
            historial: [
              { estado: "recibido", fecha: "2026-12-07T12:00:00.000Z" },
            ],
          },
          201,
        ),
      );

      expect(
        await screen.findByText(/Tu número de pedido es/),
      ).toBeTruthy();
      expect(screen.getByText("87")).toBeTruthy();
      expect(store.getState().carrito).toMatchObject({
        estadoEnvio: "completado",
        items: [],
        cooperativaId: null,
        ultimoPedidoConfirmado: { id: 87, cooperativaId: 1 },
      });
      await waitFor(() => {
        expect(fetchPedido).toHaveBeenCalledTimes(3);
        expect(store.getState().catalogo.productos[0]?.stock).toBe(4);
      });
      fireEvent.change(screen.getByLabelText("Cooperativa"), {
        target: { value: "2" },
      });
      await waitFor(() => {
        expect(fetchPedido).toHaveBeenCalledTimes(4);
        expect(store.getState().catalogo.cooperativaSeleccionadaId).toBe(2);
      });
      expect(JSON.parse(String(fetchPedido.mock.calls[1]?.[1]?.body))).toEqual({
        cooperativaId: 1,
        items: [{ productoId: 51, cantidad: 1 }],
      });
    });

    it("valida datos antes de crear y envía un producto válido", async () => {
      const fetchProductos = vi
        .fn()
        .mockResolvedValueOnce(
          respuestaJson({ pagina: 1, porPagina: 20, productos: [] }),
        )
        .mockResolvedValueOnce(
          respuestaJson(
            { id: 5, nombre: "Quesillo", precio: 1850.5, stock: 4 },
            201,
          ),
        );
      vi.stubGlobal("fetch", fetchProductos);
      renderizarRuta("/productos", (nuevoStore) =>
        nuevoStore.dispatch(
          guardarSesion({
            token: "jwt-cooperativa",
            rol: "cooperativa",
            cooperativaId: 42,
          }),
        ),
      );

      fireEvent.click(screen.getByRole("button", { name: "Crear producto" }));
      expect((await screen.findByRole("alert")).textContent).toContain(
        "El nombre del producto es obligatorio.",
      );
      expect(fetchProductos).toHaveBeenCalledTimes(1);

      fireEvent.change(screen.getByLabelText("Nombre"), {
        target: { value: "  Quesillo  " },
      });
      fireEvent.change(screen.getByLabelText("Precio (ARS)"), {
        target: { value: "0" },
      });
      fireEvent.change(screen.getByLabelText("Stock"), {
        target: { value: "4" },
      });
      fireEvent.click(screen.getByRole("button", { name: "Crear producto" }));
      expect((await screen.findByRole("alert")).textContent).toContain(
        "El precio debe ser mayor que cero",
      );
      expect(fetchProductos).toHaveBeenCalledTimes(1);

      fireEvent.change(screen.getByLabelText("Precio (ARS)"), {
        target: { value: "1850,50" },
      });
      fireEvent.click(screen.getByRole("button", { name: "Crear producto" }));

      expect(await screen.findByRole("heading", { name: "Quesillo" })).toBeTruthy();
      const [url, opciones] = fetchProductos.mock.calls[1] ?? [];
      expect(url).toBe("http://localhost:3000/productos");
      expect(opciones?.method).toBe("POST");
      expect(JSON.parse(String(opciones?.body))).toEqual({
        nombre: "Quesillo",
        precio: 1850.5,
        stock: 4,
      });
    });

    it("edita un producto existente con PATCH", async () => {
      const fetchProductos = vi
        .fn()
        .mockResolvedValueOnce(
          respuestaJson({
            pagina: 1,
            porPagina: 20,
            productos: [{ id: 7, nombre: "Pan casero", precio: 900, stock: 3 }],
          }),
        )
        .mockResolvedValueOnce(
          respuestaJson({ id: 7, nombre: "Pan integral", precio: 1100, stock: 5 }),
        );
      vi.stubGlobal("fetch", fetchProductos);
      renderizarRuta("/productos", (nuevoStore) =>
        nuevoStore.dispatch(
          guardarSesion({
            token: "jwt-cooperativa",
            rol: "cooperativa",
            cooperativaId: 42,
          }),
        ),
      );

      fireEvent.click(await screen.findByRole("button", { name: "Editar Pan casero" }));
      fireEvent.change(screen.getByLabelText("Nombre"), {
        target: { value: "Pan integral" },
      });
      fireEvent.change(screen.getByLabelText("Precio (ARS)"), {
        target: { value: "1100" },
      });
      fireEvent.change(screen.getByLabelText("Stock"), {
        target: { value: "5" },
      });
      fireEvent.click(screen.getByRole("button", { name: "Guardar cambios" }));

      expect(await screen.findByRole("heading", { name: "Pan integral" })).toBeTruthy();
      const [url, opciones] = fetchProductos.mock.calls[1] ?? [];
      expect(url).toBe("http://localhost:3000/productos/7");
      expect(opciones?.method).toBe("PATCH");
    });

    it("confirma la baja lógica antes de ejecutar DELETE", async () => {
      const fetchProductos = vi
        .fn()
        .mockResolvedValueOnce(
          respuestaJson({
            pagina: 1,
            porPagina: 20,
            productos: [{ id: 9, nombre: "Té de altura", precio: 700, stock: 2 }],
          }),
        )
        .mockResolvedValueOnce(new Response(null, { status: 204 }));
      vi.stubGlobal("fetch", fetchProductos);
      renderizarRuta("/productos", (nuevoStore) =>
        nuevoStore.dispatch(
          guardarSesion({
            token: "jwt-cooperativa",
            rol: "cooperativa",
            cooperativaId: 42,
          }),
        ),
      );

      fireEvent.click(
        await screen.findByRole("button", { name: "Dar de baja Té de altura" }),
      );
      expect(screen.getByRole("alertdialog")).toBeTruthy();
      expect(fetchProductos).toHaveBeenCalledTimes(1);
      fireEvent.click(screen.getByRole("button", { name: "Dar de baja" }));

      await waitFor(() => expect(fetchProductos).toHaveBeenCalledTimes(2));
      expect(await screen.findByText("Todavía no tenés productos publicados.")).toBeTruthy();
      expect(fetchProductos.mock.calls[1]?.[1]?.method).toBe("DELETE");
    });
  });

  it("guarda la sesión de cooperativa y navega a productos", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(
        respuestaJson({
          token: "jwt-cooperativa",
          rol: "cooperativa",
          cooperativaId: 42,
        }),
      ),
    );
    const { store } = renderizarRuta("/login");

    fireEvent.change(screen.getByLabelText("Correo electrónico"), {
      target: { value: "cooperativa@ejemplo.com" },
    });
    fireEvent.change(screen.getByLabelText("Contraseña"), {
      target: { value: "secreto" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Ingresar" }));

    expect(
      await screen.findByRole("heading", { name: "Mis productos" }),
    ).toBeTruthy();
    expect(store.getState().auth).toEqual({
      token: "jwt-cooperativa",
      rol: "cooperativa",
      cooperativaId: 42,
    });
  });

  it("muestra el error de credenciales y conserva el store vacío", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(
        respuestaJson({ error: "Credenciales inválidas" }, 401),
      ),
    );
    const { store } = renderizarRuta("/login");

    fireEvent.change(screen.getByLabelText("Correo electrónico"), {
      target: { value: "persona@ejemplo.com" },
    });
    fireEvent.change(screen.getByLabelText("Contraseña"), {
      target: { value: "incorrecta" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Ingresar" }));

    expect((await screen.findByRole("alert")).textContent).toBe(
      "Credenciales inválidas",
    );
    expect(store.getState().auth).toEqual({
      token: null,
      rol: null,
      cooperativaId: null,
    });
  });

  it("redirige a login cuando productos se visita sin sesión", async () => {
    renderizarRuta("/productos");

    expect(
      await screen.findByRole("heading", { name: "Feria Andina" }),
    ).toBeTruthy();
    expect(screen.getByLabelText("Correo electrónico")).toBeTruthy();
  });

  it("redirige al comprador desde productos hacia el catálogo", async () => {
    const { store } = renderizarRuta("/productos", (nuevoStore) =>
      nuevoStore.dispatch(
        guardarSesion({
          token: "jwt-comprador",
          rol: "comprador",
          cooperativaId: null,
        }),
      ),
    );

    expect(await screen.findByRole("heading", { name: "Catálogo" })).toBeTruthy();
    expect(store.getState().auth.rol).toBe("comprador");
  });
});
