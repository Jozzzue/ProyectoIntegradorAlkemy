import { useState, type FormEvent, type ReactNode } from "react";
import { NavLink, Navigate, Route, Routes, useNavigate } from "react-router-dom";
import { solicitar } from "./api/cliente";
import { Catalogo, GestionProductos } from "./catalogo";
import { BandejaPedidos } from "./pedidos";
import { PanelVentas } from "./ventas";
import { cerrarSesion, guardarSesion, type Rol, type Sesion } from "./store/authSlice";
import { useAppDispatch, useAppSelector } from "./store/hooks";

interface Credenciales {
  email: string;
  password: string;
}

function rutaParaRol(rol: Rol): string {
  return rol === "comprador" ? "/catalogo" : "/productos";
}

function RutaProtegida({
  rolRequerido,
  children,
}: {
  rolRequerido: Rol;
  children: ReactNode;
}) {
  const { token, rol } = useAppSelector((estado) => estado.auth);

  if (token === null || rol === null) {
    return <Navigate to="/login" replace />;
  }

  if (rol !== rolRequerido) {
    return <Navigate to={rutaParaRol(rol)} replace />;
  }

  return children;
}

function Login() {
  const dispatch = useAppDispatch();
  const navigate = useNavigate();
  const { token, rol } = useAppSelector((estado) => estado.auth);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [enviando, setEnviando] = useState(false);

  if (token !== null && rol !== null) {
    return <Navigate to={rutaParaRol(rol)} replace />;
  }

  async function ingresar(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault();

    if (enviando) {
      return;
    }

    setError(null);
    setEnviando(true);

    try {
      const sesion = await solicitar<Sesion>("/login", {
        method: "POST",
        body: JSON.stringify({ email, password } satisfies Credenciales),
      });
      dispatch(guardarSesion(sesion));
      navigate(rutaParaRol(sesion.rol), { replace: true });
    } catch (error) {
      setError(
        error instanceof Error
          ? error.message
          : "No se pudo iniciar sesión. Inténtalo nuevamente.",
      );
    } finally {
      setEnviando(false);
    }
  }

  return (
    <main className="pantalla-inicio">
      <section className="tarjeta-login" aria-labelledby="titulo-login">
        <p className="marca-superior">FERIA ARTESANAL · ANDES</p>
        <h1 id="titulo-login">Feria Andina</h1>
        <p className="introduccion">Ingresá para continuar con tu feria.</p>

        <form className="formulario-login" onSubmit={ingresar}>
          <div className="campo">
            <label htmlFor="email">Correo electrónico</label>
            <input
              autoComplete="email"
              id="email"
              name="email"
              onChange={(evento) => setEmail(evento.target.value)}
              required
              type="email"
              value={email}
            />
          </div>
          <div className="campo">
            <label htmlFor="password">Contraseña</label>
            <input
              autoComplete="current-password"
              id="password"
              name="password"
              onChange={(evento) => setPassword(evento.target.value)}
              required
              type="password"
              value={password}
            />
          </div>

          {error !== null && (
            <p className="mensaje-error" role="alert">
              {error}
            </p>
          )}

          <button className="boton-principal" disabled={enviando} type="submit">
            {enviando ? "Ingresando..." : "Ingresar"}
          </button>
        </form>
      </section>
    </main>
  );
}

function PaginaRol({
  rol,
  titulo,
  children,
}: {
  rol: Rol;
  titulo: string;
  children: ReactNode;
}) {
  const dispatch = useAppDispatch();
  const navigate = useNavigate();

  function salir() {
    dispatch(cerrarSesion());
    navigate("/login", { replace: true });
  }

  return (
    <main className="pantalla-interna">
      <header className="barra-superior">
        <div>
          <p className="marca-superior">FERIA ARTESANAL · ANDES</p>
          <h1>Feria Andina</h1>
        </div>
        <div className="acciones-sesion">
          <span className="etiqueta-rol">
            {rol === "comprador" ? "Comprador" : "Cooperativa"}
          </span>
          <button className="boton-secundario" onClick={salir} type="button">
            Cerrar sesión
          </button>
        </div>
      </header>
      {rol === "cooperativa" && (
        <nav aria-label="Navegación de cooperativa" className="navegacion-cooperativa">
          <NavLink
            className={({ isActive }) =>
              isActive ? "enlace-cooperativa activo" : "enlace-cooperativa"
            }
            to="/productos"
          >
            Productos
          </NavLink>
          <NavLink
            className={({ isActive }) =>
              isActive ? "enlace-cooperativa activo" : "enlace-cooperativa"
            }
            to="/pedidos"
          >
            Pedidos
          </NavLink>
          <NavLink
            className={({ isActive }) =>
              isActive ? "enlace-cooperativa activo" : "enlace-cooperativa"
            }
            to="/ventas"
          >
            Ventas
          </NavLink>
        </nav>
      )}
      <section className="contenido-inicial">
        <h2>{titulo}</h2>
        {children}
      </section>
    </main>
  );
}

function DestinoSegunSesion() {
  const { token, rol } = useAppSelector((estado) => estado.auth);

  return (
    <Navigate
      to={token !== null && rol !== null ? rutaParaRol(rol) : "/login"}
      replace
    />
  );
}

export function App() {
  return (
    <Routes>
      <Route element={<Login />} path="/login" />
      <Route
        element={
          <RutaProtegida rolRequerido="comprador">
            <PaginaRol rol="comprador" titulo="Catálogo">
              <Catalogo />
            </PaginaRol>
          </RutaProtegida>
        }
        path="/catalogo"
      />
      <Route
        element={
          <RutaProtegida rolRequerido="cooperativa">
            <PaginaRol rol="cooperativa" titulo="Mis productos">
              <GestionProductos />
            </PaginaRol>
          </RutaProtegida>
        }
        path="/productos"
      />
      <Route
        element={
          <RutaProtegida rolRequerido="cooperativa">
            <PaginaRol rol="cooperativa" titulo="Mis pedidos">
              <BandejaPedidos />
            </PaginaRol>
          </RutaProtegida>
        }
        path="/pedidos"
      />
      <Route
        element={
          <RutaProtegida rolRequerido="cooperativa">
            <PaginaRol rol="cooperativa" titulo="Mis ventas">
              <PanelVentas />
            </PaginaRol>
          </RutaProtegida>
        }
        path="/ventas"
      />
      <Route element={<DestinoSegunSesion />} path="*" />
    </Routes>
  );
}
