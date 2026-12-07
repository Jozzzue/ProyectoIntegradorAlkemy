import { useEffect } from "react";
import {
  cambiarEstadoPedido,
  cambiarFiltroEstado,
  cambiarPaginaPedidos,
  listarPedidos,
  type EstadoPedido,
  type FiltroEstadoPedido,
  type Pedido,
} from "./store/pedidosSlice";
import { useAppDispatch, useAppSelector } from "./store/hooks";

const formatoPrecio = new Intl.NumberFormat("es-AR", {
  style: "currency",
  currency: "ARS",
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

const formatoFecha = new Intl.DateTimeFormat("es-AR", {
  dateStyle: "short",
  timeStyle: "short",
});

const etiquetasEstado: Record<EstadoPedido, string> = {
  recibido: "Recibido",
  preparado: "Preparado",
  entregado: "Entregado",
};

function esFiltroEstado(valor: string): valor is FiltroEstadoPedido {
  return (
    valor === "todos" ||
    valor === "recibido" ||
    valor === "preparado" ||
    valor === "entregado"
  );
}

function TarjetaPedido({ pedido }: { pedido: Pedido }) {
  const dispatch = useAppDispatch();
  const actualizando = useAppSelector((estado) =>
    estado.pedidos.idsActualizando.includes(pedido.id),
  );
  const accionSiguiente =
    pedido.estado === "recibido"
      ? { texto: "Preparar", estado: "preparado" as const }
      : pedido.estado === "preparado"
        ? { texto: "Entregar", estado: "entregado" as const }
        : null;

  return (
    <li className="tarjeta-pedido">
      <div className="encabezado-pedido">
        <h3>Pedido #{pedido.id}</h3>
        <span className={`estado-pedido estado-${pedido.estado}`}>
          {etiquetasEstado[pedido.estado]}
        </span>
      </div>
      <p className="total-pedido">
        Total: <strong>{formatoPrecio.format(pedido.total)}</strong>
      </p>
      <time className="fecha-pedido" dateTime={pedido.creadoEn}>
        {formatoFecha.format(new Date(pedido.creadoEn))}
      </time>
      <ul aria-label={`Productos del pedido ${pedido.id}`} className="items-pedido">
        {pedido.items.map((item) => (
          <li key={item.productoId}>
            <span>{item.nombre}</span>
            <strong>Cantidad: {item.cantidad}</strong>
          </li>
        ))}
      </ul>
      {accionSiguiente !== null && (
        <button
          className="boton-principal boton-accion-pedido"
          disabled={actualizando}
          onClick={() =>
            dispatch(
              cambiarEstadoPedido({ id: pedido.id, estado: accionSiguiente.estado }),
            )
          }
          type="button"
        >
          {actualizando ? "Actualizando..." : accionSiguiente.texto}
        </button>
      )}
    </li>
  );
}

export function BandejaPedidos() {
  const dispatch = useAppDispatch();
  const { pedidos, pagina, porPagina, estado, cargando, error } = useAppSelector(
    (store) => store.pedidos,
  );

  useEffect(() => {
    void dispatch(listarPedidos({ pagina, estado }));
  }, [dispatch, pagina, estado]);

  return (
    <div className="vista-pedidos">
      <div className="filtro-pedidos">
        <label htmlFor="filtro-estado-pedidos">Filtrar por estado</label>
        <select
          id="filtro-estado-pedidos"
          onChange={(evento) => {
            if (esFiltroEstado(evento.target.value)) {
              dispatch(cambiarFiltroEstado(evento.target.value));
            }
          }}
          value={estado}
        >
          <option value="todos">Todos los estados</option>
          <option value="recibido">Recibido</option>
          <option value="preparado">Preparado</option>
          <option value="entregado">Entregado</option>
        </select>
      </div>

      {error !== null && (
        <p className="mensaje-error" role="alert">
          {error}
        </p>
      )}
      {cargando && <p className="mensaje-carga">Cargando pedidos...</p>}
      {!cargando && error === null && pedidos.length === 0 && (
        <p className="mensaje-vacio">Todavía no hay pedidos para mostrar.</p>
      )}
      {pedidos.length > 0 && (
        <ul aria-label="Pedidos de la cooperativa" className="lista-pedidos">
          {pedidos.map((pedido) => (
            <TarjetaPedido key={pedido.id} pedido={pedido} />
          ))}
        </ul>
      )}

      {(pagina > 1 || pedidos.length === porPagina) && (
        <nav aria-label="Paginación de pedidos" className="paginacion-pedidos">
          <button
            className="boton-secundario"
            disabled={pagina <= 1 || cargando}
            onClick={() => dispatch(cambiarPaginaPedidos(pagina - 1))}
            type="button"
          >
            Anterior
          </button>
          <span>Página {pagina}</span>
          <button
            className="boton-secundario"
            disabled={pedidos.length < porPagina || cargando}
            onClick={() => dispatch(cambiarPaginaPedidos(pagina + 1))}
            type="button"
          >
            Siguiente
          </button>
        </nav>
      )}
    </div>
  );
}
