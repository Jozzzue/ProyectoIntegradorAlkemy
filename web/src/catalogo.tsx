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
import {
  agregarProducto,
  confirmarPedido,
  decrementarCantidad,
  incrementarCantidad,
  quitarProducto,
  reemplazarCarritoYAgregar,
} from "./store/carritoSlice";
import { useAppDispatch, useAppSelector } from "./store/hooks";

const MAXIMO_ID = 2_147_483_647;

function ListaProductos({
  productos,
  editable = false,
  cooperativaId,
  alAgregar,
  alEditar,
  alEliminar,
}: {
  productos: Producto[];
  editable?: boolean;
  cooperativaId?: number;
  alAgregar?: (producto: Producto) => void;
  alEditar?: (producto: Producto) => void;
  alEliminar?: (producto: Producto) => void;
}) {
  const dispatch = useAppDispatch();
  const itemsCarrito = useAppSelector((estado) => estado.carrito.items);
  const enviandoPedido = useAppSelector(
    (estado) => estado.carrito.estadoEnvio === "enviando",
  );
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
          {!editable && cooperativaId !== undefined && (
            <div className="acciones-carrito-producto">
              {(() => {
                const item = itemsCarrito.find(
                  (seleccionado) => seleccionado.productoId === producto.id,
                );
                if (item === undefined) {
                  return (
                    <button
                      aria-label={`Agregar ${producto.nombre} al carrito`}
                      className="boton-principal boton-agregar-carrito"
                      disabled={producto.stock === 0 || enviandoPedido}
                      onClick={() => {
                        if (alAgregar !== undefined) {
                          alAgregar(producto);
                        } else {
                          dispatch(agregarProducto({ cooperativaId, producto }));
                        }
                      }}
                      type="button"
                    >
                      {producto.stock === 0 ? "Sin stock" : "Agregar"}
                    </button>
                  );
                }

                return (
                  <div
                    aria-label={`Cantidad de ${producto.nombre} en el carrito`}
                    className="controles-cantidad"
                  >
                    <button
                      aria-label={`Quitar una unidad de ${producto.nombre}`}
                      className="boton-control-cantidad"
                      disabled={item.cantidad <= 1 || enviandoPedido}
                      onClick={() => dispatch(decrementarCantidad(producto.id))}
                      type="button"
                    >
                      −
                    </button>
                    <span aria-live="polite">{item.cantidad}</span>
                    <button
                      aria-label={`Agregar una unidad de ${producto.nombre}`}
                      className="boton-control-cantidad"
                      disabled={item.cantidad >= item.stock || enviandoPedido}
                      onClick={() => dispatch(incrementarCantidad(producto.id))}
                      type="button"
                    >
                      +
                    </button>
                    <button
                      aria-label={`Quitar ${producto.nombre} del carrito`}
                      className="boton-quitar-carrito"
                      disabled={enviandoPedido}
                      onClick={() => dispatch(quitarProducto(producto.id))}
                      type="button"
                    >
                      Quitar
                    </button>
                  </div>
                );
              })()}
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
  cooperativaId,
  alAgregar,
}: {
  cargando: boolean;
  error: string | null;
  productos: Producto[];
  cooperativaId: number;
  alAgregar: (producto: Producto) => void;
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
      {productos.length > 0 && (
        <ListaProductos
          alAgregar={alAgregar}
          cooperativaId={cooperativaId}
          productos={productos}
        />
      )}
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
  const carrito = useAppSelector((estado) => estado.carrito);
  const [mostrarIdPersonalizado, setMostrarIdPersonalizado] = useState(false);
  const [idPersonalizado, setIdPersonalizado] = useState("");
  const [errorSelector, setErrorSelector] = useState<string | null>(null);
  const [productoPendiente, setProductoPendiente] = useState<Producto | null>(
    null,
  );
  const formatoPrecio = new Intl.NumberFormat("es-AR", {
    style: "currency",
    currency: "ARS",
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });

  useEffect(() => {
    void dispatch(
      listarProductos({ cooperativaId: cooperativaSeleccionadaId, pagina }),
    );
  }, [cooperativaSeleccionadaId, dispatch, pagina]);

  function agregarAlCarrito(producto: Producto) {
    if (
      carrito.cooperativaId !== null &&
      carrito.cooperativaId !== cooperativaSeleccionadaId
    ) {
      setProductoPendiente(producto);
      return;
    }
    dispatch(
      agregarProducto({ cooperativaId: cooperativaSeleccionadaId, producto }),
    );
  }

  function reemplazarCarrito() {
    if (productoPendiente === null) {
      return;
    }
    dispatch(
      reemplazarCarritoYAgregar({
        cooperativaId: cooperativaSeleccionadaId,
        producto: productoPendiente,
      }),
    );
    setProductoPendiente(null);
  }

  async function enviarPedido() {
    const resultado = await dispatch(confirmarPedido());
    if (!confirmarPedido.fulfilled.match(resultado)) {
      return;
    }

    const pedidoCooperativaId = resultado.payload.cooperativaId;
    if (cooperativaSeleccionadaId !== pedidoCooperativaId) {
      dispatch(seleccionarCooperativa(pedidoCooperativaId));
    } else {
      void dispatch(
        listarProductos({ cooperativaId: pedidoCooperativaId, pagina: 1 }),
      );
    }
  }

  const totalCarrito =
    Math.round(
      carrito.items.reduce(
        (total, item) => total + Math.round(item.precio * 100) * item.cantidad,
        0,
      ),
    ) / 100;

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
          disabled={carrito.estadoEnvio === "enviando"}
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
          <EstadoLista
            alAgregar={agregarAlCarrito}
            cargando={cargando}
            cooperativaId={cooperativaSeleccionadaId}
            error={error}
            productos={productos}
          />
          {!cargando && mostrarPaginacion && <PaginacionProductos />}
        </>
      )}
      {carrito.ultimoPedidoConfirmado !== null && (
        <p className="pedido-confirmado" role="status">
          ¡Pedido confirmado! Tu número de pedido es{" "}
          <strong>{carrito.ultimoPedidoConfirmado.id}</strong>.
        </p>
      )}
      <section aria-labelledby="titulo-carrito" className="resumen-carrito">
        <h3 id="titulo-carrito">Tu carrito</h3>
        {carrito.items.length === 0 ? (
          <p className="mensaje-vacio">Todavía no agregaste productos.</p>
        ) : (
          <>
            <p className="cooperativa-carrito">
              Pedido para Cooperativa {carrito.cooperativaId}
            </p>
            <ul className="items-resumen-carrito">
              {carrito.items.map((item) => (
                <li key={item.productoId}>
                  <span>
                    {item.nombre} · {item.cantidad} ×{" "}
                    {formatoPrecio.format(item.precio)}
                  </span>
                  <strong>
                    {formatoPrecio.format(item.precio * item.cantidad)}
                  </strong>
                </li>
              ))}
            </ul>
            <p className="total-carrito">
              Total: <strong>{formatoPrecio.format(totalCarrito)}</strong>
            </p>
          </>
        )}
        {carrito.error !== null && (
          <p className="mensaje-error" role="alert">
            {carrito.error}
          </p>
        )}
        <button
          className="boton-principal"
          disabled={
            carrito.items.length === 0 || carrito.estadoEnvio === "enviando"
          }
          onClick={() => void enviarPedido()}
          type="button"
        >
          {carrito.estadoEnvio === "enviando"
            ? "Enviando pedido..."
            : "Confirmar pedido"}
        </button>
      </section>

      {productoPendiente !== null && (
        <div className="fondo-dialogo">
          <section
            aria-describedby="descripcion-cambio-carrito"
            aria-labelledby="titulo-cambio-carrito"
            aria-modal="true"
            className="dialogo-baja dialogo-cambio-carrito"
            onKeyDown={(evento) => {
              if (evento.key === "Escape") {
                setProductoPendiente(null);
              }
            }}
            role="alertdialog"
            tabIndex={-1}
          >
            <h3 id="titulo-cambio-carrito">Cambiar cooperativa del pedido</h3>
            <p id="descripcion-cambio-carrito">
              El carrito actual es de la Cooperativa {carrito.cooperativaId}.
              Para agregar «{productoPendiente.nombre}» de la Cooperativa{" "}
              {cooperativaSeleccionadaId}, se vaciará el carrito actual.
            </p>
            <div className="acciones-dialogo">
              <button
                autoFocus
                className="boton-secundario"
                disabled={carrito.estadoEnvio === "enviando"}
                onClick={() => setProductoPendiente(null)}
                type="button"
              >
                Mantener carrito
              </button>
              <button
                className="boton-principal"
                disabled={carrito.estadoEnvio === "enviando"}
                onClick={reemplazarCarrito}
                type="button"
              >
                Vaciar y agregar
              </button>
            </div>
          </section>
        </div>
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
