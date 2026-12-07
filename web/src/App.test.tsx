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
