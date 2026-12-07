import { useEffect, useState, type FormEvent } from "react";
import {
  cambiarPagina,
  crearProducto,
  editarProducto,
  eliminarProducto,
  listarProductos,
  seleccionarCooperativa,
  type Producto,
} from "./store/catalogoSlice";
import { useAppDispatch, useAppSelector } from "./store/hooks";

const MAXIMO_ID = 2_147_483_647;

function ListaProductos({
  productos,
  editable = false,
  alEditar,
  alEliminar,
}: {
  productos: Producto[];
  editable?: boolean;
  alEditar?: (producto: Producto) => void;
  alEliminar?: (producto: Producto) => void;
}) {
  const formatoPrecio = new Intl.NumberFormat("es-AR", {
    style: "currency",
    currency: "ARS",
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });

  return (
    <ul className="lista-productos">
      {productos.map((producto) => (
        <li className="tarjeta-producto" key={producto.id}>
          <div className="datos-producto">
            <h3>{producto.nombre}</h3>
            <p className="precio-producto">{formatoPrecio.format(producto.precio)}</p>
            <p
              className={
                producto.stock === 0
                  ? "stock-producto stock-agotado"
                  : "stock-producto"
              }
            >
              {producto.stock === 0 ? "Sin stock" : `Stock: ${producto.stock}`}
            </p>
          </div>
          {editable && (
            <div className="acciones-producto">
              <button
                aria-label={`Editar ${producto.nombre}`}
                className="boton-secundario"
                onClick={() => alEditar?.(producto)}
                type="button"
              >
                Editar
              </button>
              <button
                aria-label={`Dar de baja ${producto.nombre}`}
                className="boton-baja"
                onClick={() => alEliminar?.(producto)}
                type="button"
              >
                Dar de baja
              </button>
            </div>
          )}
        </li>
      ))}
    </ul>
  );
}

function PaginacionProductos() {
  const dispatch = useAppDispatch();
  const { pagina, porPagina, productos } = useAppSelector(
    (estado) => estado.catalogo,
  );
  const mostrarSiguiente = productos.length === porPagina;

  return (
    <nav aria-label="Paginación de productos" className="paginacion-productos">
      {pagina > 1 && (
        <button
          className="boton-secundario"
          onClick={() => dispatch(cambiarPagina(pagina - 1))}
          type="button"
        >
          Anterior
        </button>
      )}
      <span aria-live="polite">Página {pagina}</span>
      {mostrarSiguiente && (
        <button
          className="boton-secundario"
          onClick={() => dispatch(cambiarPagina(pagina + 1))}
          type="button"
        >
          Siguiente
        </button>
      )}
    </nav>
  );
}

function EstadoLista({
  cargando,
  error,
  productos,
}: {
  cargando: boolean;
  error: string | null;
  productos: Producto[];
}) {
  return (
    <>
      {error !== null && (
        <p className="mensaje-error" role="alert">
          {error}
        </p>
      )}
      {cargando && (
        <p aria-live="polite" className="mensaje-carga" role="status">
          Cargando productos...
        </p>
      )}
      {!cargando && error === null && productos.length === 0 && (
        <p className="mensaje-vacio">Todavía no hay productos para mostrar.</p>
      )}
      {productos.length > 0 && <ListaProductos productos={productos} />}
    </>
  );
}

export function Catalogo() {
  const dispatch = useAppDispatch();
  const {
    productos,
    pagina,
    porPagina,
    cargando,
    error,
    cooperativaSeleccionadaId,
  } = useAppSelector((estado) => estado.catalogo);
  const [mostrarIdPersonalizado, setMostrarIdPersonalizado] = useState(false);
  const [idPersonalizado, setIdPersonalizado] = useState("");
  const [errorSelector, setErrorSelector] = useState<string | null>(null);

  useEffect(() => {
    void dispatch(
      listarProductos({ cooperativaId: cooperativaSeleccionadaId, pagina }),
    );
  }, [cooperativaSeleccionadaId, dispatch, pagina]);

  function seleccionarOpcion(valor: string) {
    setErrorSelector(null);
    if (valor === "otra") {
      setMostrarIdPersonalizado(true);
      return;
    }

    setMostrarIdPersonalizado(false);
    const cooperativaId = Number(valor);
    if (
      cooperativaId !== cooperativaSeleccionadaId ||
      pagina !== 1
    ) {
      dispatch(seleccionarCooperativa(cooperativaId));
    }
  }

  function aplicarIdPersonalizado(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault();
    const id = idPersonalizado.trim();

    if (!/^\d+$/.test(id) || Number(id) < 1 || Number(id) > MAXIMO_ID) {
      setErrorSelector("Ingresá un ID de cooperativa entero y positivo.");
      return;
    }

    setErrorSelector(null);
    const cooperativaId = Number(id);
    if (cooperativaId === cooperativaSeleccionadaId && pagina === 1) {
      void dispatch(listarProductos({ cooperativaId, pagina: 1 }));
    } else {
      dispatch(seleccionarCooperativa(cooperativaId));
    }
  }

  const opcionSeleccionada = mostrarIdPersonalizado
    ? "otra"
    : String(cooperativaSeleccionadaId);
  const idValido =
    Number.isInteger(cooperativaSeleccionadaId) &&
    cooperativaSeleccionadaId > 0 &&
    cooperativaSeleccionadaId <= MAXIMO_ID;
  const mostrarPaginacion = pagina > 1 || productos.length === porPagina;

  return (
    <div className="vista-productos">
      <div className="selector-cooperativa">
        <label htmlFor="cooperativa-catalogo">Cooperativa</label>
        <select
          id="cooperativa-catalogo"
          onChange={(evento) => seleccionarOpcion(evento.target.value)}
          value={opcionSeleccionada === "1" || opcionSeleccionada === "2"
            ? opcionSeleccionada
            : "otra"}
        >
          <option value="1">Cooperativa 1</option>
          <option value="2">Cooperativa 2</option>
          <option value="otra">Ingresar otro ID</option>
        </select>
      </div>
      {mostrarIdPersonalizado && (
        <form className="selector-id-form" onSubmit={aplicarIdPersonalizado}>
          <div className="campo">
            <label htmlFor="id-cooperativa-personalizado">
              ID de cooperativa
            </label>
            <input
              id="id-cooperativa-personalizado"
              inputMode="numeric"
              max={MAXIMO_ID}
              min={1}
              onChange={(evento) => setIdPersonalizado(evento.target.value)}
              type="number"
              value={idPersonalizado}
            />
          </div>
          <button className="boton-principal" type="submit">
            Ver catálogo
          </button>
        </form>
      )}
      {errorSelector !== null && (
        <p className="mensaje-error" role="alert">
          {errorSelector}
        </p>
      )}
      {!idValido ? (
        <p className="mensaje-error" role="alert">
          No se encontró un ID válido para la cooperativa seleccionada.
        </p>
      ) : (
        <>
          <EstadoLista cargando={cargando} error={error} productos={productos} />
          {!cargando && mostrarPaginacion && <PaginacionProductos />}
        </>
      )}
    </div>
  );
}

function validarProducto(
  nombre: string,
  precio: string,
  stock: string,
): { error: string; datos?: never } | { error?: never; datos: { nombre: string; precio: number; stock: number } } {
  const nombreLimpio = nombre.trim();
  if (nombreLimpio.length === 0) {
    return { error: "El nombre del producto es obligatorio." };
  }
  if (nombreLimpio.length > 150) {
    return { error: "El nombre no puede superar los 150 caracteres." };
  }

  const precioLimpio = precio.trim();
  if (!/^\d+(?:[.,]\d{1,2})?$/.test(precioLimpio)) {
    return { error: "Ingresá un precio mayor que cero con hasta dos decimales." };
  }
  const precioNumerico = Number(precioLimpio.replace(",", "."));
  if (
    !Number.isFinite(precioNumerico) ||
    precioNumerico <= 0 ||
    precioNumerico > 99_999_999.99
  ) {
    return { error: "El precio debe ser mayor que cero y no superar $ 99.999.999,99." };
  }

  if (!/^\d+$/.test(stock)) {
    return { error: "El stock debe ser un número entero igual o mayor que cero." };
  }
  const stockNumerico = Number(stock);
  if (!Number.isSafeInteger(stockNumerico) || stockNumerico > MAXIMO_ID) {
    return { error: "El stock no puede superar 2.147.483.647 unidades." };
  }

  return {
    datos: {
      nombre: nombreLimpio,
      precio: precioNumerico,
      stock: stockNumerico,
    },
  };
}

export function GestionProductos() {
  const dispatch = useAppDispatch();
  const cooperativaId = useAppSelector((estado) => estado.auth.cooperativaId);
  const { productos, pagina, porPagina, cargando, guardando, error } =
    useAppSelector((estado) => estado.catalogo);
  const [productoEditado, setProductoEditado] = useState<Producto | null>(null);
  const [productoPorDarDeBaja, setProductoPorDarDeBaja] =
    useState<Producto | null>(null);
  const [nombre, setNombre] = useState("");
  const [precio, setPrecio] = useState("");
  const [stock, setStock] = useState("");
  const [errorFormulario, setErrorFormulario] = useState<string | null>(null);

  useEffect(() => {
    if (cooperativaId !== null && cooperativaId > 0) {
      void dispatch(listarProductos({ cooperativaId, pagina }));
    }
  }, [cooperativaId, dispatch, pagina]);

  function iniciarEdicion(producto: Producto) {
    setProductoEditado(producto);
    setNombre(producto.nombre);
    setPrecio(String(producto.precio));
    setStock(String(producto.stock));
    setErrorFormulario(null);
  }

  function cancelarEdicion() {
    setProductoEditado(null);
    setNombre("");
    setPrecio("");
    setStock("");
    setErrorFormulario(null);
  }

  async function guardarProducto(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault();
    const validacion = validarProducto(nombre, precio, stock);
    if (validacion.error !== undefined) {
      setErrorFormulario(validacion.error);
      return;
    }

    setErrorFormulario(null);
    const resultado =
      productoEditado === null
        ? await dispatch(crearProducto(validacion.datos))
        : await dispatch(
            editarProducto({
              id: productoEditado.id,
              cambios: validacion.datos,
            }),
          );

    if (
      crearProducto.fulfilled.match(resultado) ||
      editarProducto.fulfilled.match(resultado)
    ) {
      cancelarEdicion();
    }
  }

  async function confirmarBaja() {
    if (productoPorDarDeBaja === null) {
      return;
    }

    const resultado = await dispatch(eliminarProducto(productoPorDarDeBaja.id));
    if (eliminarProducto.fulfilled.match(resultado)) {
      setProductoPorDarDeBaja(null);
    }
  }

  if (cooperativaId === null || cooperativaId < 1) {
    return (
      <p className="mensaje-error" role="alert">
        No se encontró un ID válido para la cooperativa autenticada.
      </p>
    );
  }

  const errorVisible = productoPorDarDeBaja === null ? error : null;
  const mostrarPaginacion = pagina > 1 || productos.length === porPagina;

  return (
    <div className="vista-productos">
      <form className="formulario-producto" noValidate onSubmit={guardarProducto}>
        <h3>{productoEditado === null ? "Crear producto" : "Editar producto"}</h3>
        <div className="campo">
          <label htmlFor="nombre-producto">Nombre</label>
          <input
            autoComplete="off"
            id="nombre-producto"
            maxLength={150}
            onChange={(evento) => setNombre(evento.target.value)}
            required
            value={nombre}
          />
        </div>
        <div className="campo">
          <label htmlFor="precio-producto">Precio (ARS)</label>
          <input
            id="precio-producto"
            inputMode="decimal"
            onChange={(evento) => setPrecio(evento.target.value)}
            required
            value={precio}
          />
        </div>
        <div className="campo">
          <label htmlFor="stock-producto">Stock</label>
          <input
            id="stock-producto"
            inputMode="numeric"
            onChange={(evento) => setStock(evento.target.value)}
            required
            value={stock}
          />
        </div>
        {errorFormulario !== null && (
          <p className="mensaje-error" role="alert">
            {errorFormulario}
          </p>
        )}
        <button className="boton-principal" disabled={guardando} type="submit">
          {guardando
            ? "Guardando..."
            : productoEditado === null
              ? "Crear producto"
              : "Guardar cambios"}
        </button>
        {productoEditado !== null && (
          <button
            className="boton-secundario boton-cancelar"
            disabled={guardando}
            onClick={cancelarEdicion}
            type="button"
          >
            Cancelar edición
          </button>
        )}
      </form>

      {errorVisible !== null && (
        <p className="mensaje-error" role="alert">
          {errorVisible}
        </p>
      )}
      {cargando && (
        <p aria-live="polite" className="mensaje-carga" role="status">
          Cargando productos...
        </p>
      )}
      {!cargando && errorVisible === null && productos.length === 0 && (
        <p className="mensaje-vacio">Todavía no tenés productos publicados.</p>
      )}
      {productos.length > 0 && (
        <ListaProductos
          alEditar={iniciarEdicion}
          alEliminar={setProductoPorDarDeBaja}
          editable
          productos={productos}
        />
      )}
      {!cargando && mostrarPaginacion && (
        <PaginacionProductos />
      )}

      {productoPorDarDeBaja !== null && (
        <div className="fondo-dialogo">
          <section
            aria-describedby="descripcion-baja"
            aria-labelledby="titulo-baja"
            aria-modal="true"
            className="dialogo-baja"
            onKeyDown={(evento) => {
              if (evento.key === "Escape" && !guardando) {
                setProductoPorDarDeBaja(null);
              }
            }}
            role="alertdialog"
            tabIndex={-1}
          >
            <h3 id="titulo-baja">Dar de baja producto</h3>
            <p id="descripcion-baja">
              ¿Querés dar de baja «{productoPorDarDeBaja.nombre}»? Esta acción lo
              quitará del catálogo activo.
            </p>
            {error !== null && (
              <p className="mensaje-error" role="alert">
                {error}
              </p>
            )}
            <div className="acciones-dialogo">
              <button
                autoFocus
                className="boton-secundario"
                disabled={guardando}
                onClick={() => setProductoPorDarDeBaja(null)}
                type="button"
              >
                Cancelar
              </button>
              <button
                className="boton-baja"
                disabled={guardando}
                onClick={() => void confirmarBaja()}
                type="button"
              >
                {guardando ? "Dando de baja..." : "Dar de baja"}
              </button>
            </div>
          </section>
        </div>
      )}
    </div>
  );
}
