import { configureStore, createListenerMiddleware } from "@reduxjs/toolkit";
import { cerrarSesion, guardarSesion, reducerAuth } from "./store/authSlice";
import { reducerCarrito } from "./store/carritoSlice";
import { reducerCatalogo } from "./store/catalogoSlice";
import { reducerPedidos } from "./store/pedidosSlice";
import { reducerVentas } from "./store/ventasSlice";

function crearStore() {
  const listenerMiddleware = createListenerMiddleware();
  const store = configureStore({
    reducer: {
      auth: reducerAuth,
      carrito: reducerCarrito,
      catalogo: reducerCatalogo,
      pedidos: reducerPedidos,
      ventas: reducerVentas,
    },
    middleware: (getDefaultMiddleware) =>
      getDefaultMiddleware().prepend(listenerMiddleware.middleware),
  });

  listenerMiddleware.startListening({
    actionCreator: guardarSesion,
    effect: ({ payload }) => {
      window.sessionStorage.setItem("sesion", JSON.stringify(payload));
    },
  });
  listenerMiddleware.startListening({
    actionCreator: cerrarSesion,
    effect: () => {
      window.sessionStorage.removeItem("sesion");
    },
  });

  return store;
}

export const store = crearStore();
export type AppStore = ReturnType<typeof crearStore>;
export type RootState = ReturnType<AppStore["getState"]>;
export type AppDispatch = AppStore["dispatch"];

export { crearStore };
