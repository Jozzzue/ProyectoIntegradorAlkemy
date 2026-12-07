import { store } from "../store";

const URL_API = import.meta.env.VITE_API_URL ?? "http://localhost:3000";

function esRespuestaError(valor: unknown): valor is { error: string } {
  return (
    typeof valor === "object" &&
    valor !== null &&
    "error" in valor &&
    typeof valor.error === "string"
  );
}

export async function solicitar<T>(
  ruta: string,
  opciones: RequestInit = {},
): Promise<T> {
  const encabezados = new Headers(opciones.headers);

  if (opciones.body !== undefined && !encabezados.has("Content-Type")) {
    encabezados.set("Content-Type", "application/json");
  }

  const token = store.getState().auth.token;

  if (token !== null) {
    encabezados.set("Authorization", `Bearer ${token}`);
  }

  let respuesta: Response;

  try {
    respuesta = await fetch(`${URL_API}${ruta}`, {
      ...opciones,
      headers: encabezados,
    });
  } catch (error) {
    throw new Error("No se pudo conectar con el servidor.", { cause: error });
  }

  if (!respuesta.ok) {
    let cuerpo: unknown;

    try {
      cuerpo = await respuesta.json();
    } catch (error) {
      throw new Error(`La solicitud falló (${respuesta.status}).`, {
        cause: error,
      });
    }

    if (esRespuestaError(cuerpo)) {
      throw new Error(cuerpo.error);
    }

    throw new Error(`La solicitud falló (${respuesta.status}).`);
  }

  if (respuesta.status === 204) {
    return undefined as T;
  }

  return (await respuesta.json()) as T;
}
