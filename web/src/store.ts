import { configureStore, createListenerMiddleware } from "@reduxjs/toolkit";
import { cerrarSesion, guardarSesion, reducerAuth } from "./store/authSlice";

function crearStore() {
  const listenerMiddleware = createListenerMiddleware();
  const store = configureStore({
    reducer: {
      auth: reducerAuth,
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
