import { useEffect, useMemo, useState } from "react";
import { listarVentas } from "./store/ventasSlice";
import { useAppDispatch, useAppSelector } from "./store/hooks";

const formatoPrecio = new Intl.NumberFormat("es-AR", {
  style: "currency",
  currency: "ARS",
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

const formatoMes = new Intl.DateTimeFormat("es-AR", {
  month: "long",
  year: "numeric",
  timeZone: "UTC",
});

function mostrarMes(mes: string): string {
  return formatoMes.format(new Date(`${mes}-01T00:00:00.000Z`));
}

export function PanelVentas() {
  const dispatch = useAppDispatch();
  const { ventas, cargando, error } = useAppSelector((estado) => estado.ventas);
  const [mesSeleccionado, setMesSeleccionado] = useState("");

  useEffect(() => {
    void dispatch(listarVentas());
  }, [dispatch]);

  const meses = useMemo(
    () => [...new Set(ventas.map((venta) => venta.mes))].sort().reverse(),
    [ventas],
  );
  const ventasVisibles =
    mesSeleccionado === ""
      ? ventas
      : ventas.filter((venta) => venta.mes === mesSeleccionado);
  const totalRecaudado = ventasVisibles.reduce(
    (total, venta) => total + venta.importe,
    0,
  );

  if (cargando) {
    return (
      <p aria-live="polite" className="mensaje-carga" role="status">
        Cargando ventas...
      </p>
    );
  }

  if (error !== null) {
    return (
      <p className="mensaje-error" role="alert">
        {error}
      </p>
    );
  }

  if (ventas.length === 0) {
    return <p className="mensaje-vacio">Todavía no hay ventas</p>;
  }

  return (
    <div className="vista-ventas">
      {meses.length > 1 && (
        <div className="filtro-ventas">
          <label htmlFor="filtro-mes-ventas">Filtrar por mes</label>
          <select
            id="filtro-mes-ventas"
            onChange={(evento) => setMesSeleccionado(evento.target.value)}
            value={mesSeleccionado}
          >
            <option value="">Todos los meses</option>
            {meses.map((mes) => (
              <option key={mes} value={mes}>
                {mostrarMes(mes)}
              </option>
            ))}
          </select>
        </div>
      )}

      <p className="resumen-ventas">
        Total recaudado: <strong>{formatoPrecio.format(totalRecaudado)}</strong>
      </p>

      <ul aria-label="Ventas por producto y mes" className="lista-ventas">
        {ventasVisibles.map((venta) => (
          <li
            className="tarjeta-venta"
            key={`${venta.mes}-${venta.productoId}`}
          >
            <h3>{venta.nombre}</h3>
            <dl className="datos-venta">
              <div>
                <dt>Mes</dt>
                <dd>{mostrarMes(venta.mes)}</dd>
              </div>
              <div>
                <dt>Unidades vendidas</dt>
                <dd>{venta.unidades}</dd>
              </div>
              <div>
                <dt>Importe</dt>
                <dd>{formatoPrecio.format(venta.importe)}</dd>
              </div>
            </dl>
          </li>
        ))}
      </ul>
    </div>
  );
}
