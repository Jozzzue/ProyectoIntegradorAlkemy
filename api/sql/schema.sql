BEGIN;

DROP TABLE IF EXISTS pedido_historial;
DROP TABLE IF EXISTS pedido_items;
DROP TABLE IF EXISTS pedidos;
DROP TABLE IF EXISTS productos;
DROP TABLE IF EXISTS usuarios;
DROP TABLE IF EXISTS cooperativas;

CREATE TABLE cooperativas (
  id integer GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  nombre varchar(150) NOT NULL,
  activa boolean NOT NULL DEFAULT true
);

CREATE TABLE usuarios (
  id integer GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  email varchar(254) NOT NULL UNIQUE,
  password_hash text NOT NULL,
  rol varchar(20) NOT NULL CHECK (rol IN ('cooperativa', 'comprador')),
  cooperativa_id integer REFERENCES cooperativas (id),
  CHECK (
    (rol = 'cooperativa' AND cooperativa_id IS NOT NULL)
    OR (rol = 'comprador' AND cooperativa_id IS NULL)
  )
);

CREATE TABLE productos (
  id integer GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  cooperativa_id integer NOT NULL REFERENCES cooperativas (id),
  nombre varchar(150) NOT NULL,
  precio numeric(10, 2) NOT NULL CHECK (precio > 0),
  stock integer NOT NULL CHECK (stock >= 0),
  activo boolean NOT NULL DEFAULT true,
  creado_en timestamp DEFAULT now()
);

CREATE INDEX idx_productos_cooperativa_activo_id
  ON productos (cooperativa_id, activo, id);

CREATE TABLE pedidos (
  id integer GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  comprador_id integer NOT NULL REFERENCES usuarios (id),
  cooperativa_id integer NOT NULL REFERENCES cooperativas (id),
  estado varchar(20) NOT NULL DEFAULT 'recibido'
    CHECK (estado IN ('recibido', 'preparado', 'entregado')),
  total numeric(12, 2) NOT NULL CHECK (total >= 0),
  creado_en timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX idx_pedidos_cooperativa_id_id
  ON pedidos (cooperativa_id, id);

CREATE INDEX idx_pedidos_comprador_id_id
  ON pedidos (comprador_id, id);

CREATE TABLE pedido_items (
  id integer GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  pedido_id integer NOT NULL REFERENCES pedidos (id) ON DELETE CASCADE,
  producto_id integer NOT NULL REFERENCES productos (id),
  cantidad integer NOT NULL CHECK (cantidad > 0),
  precio_unitario numeric(10, 2) NOT NULL CHECK (precio_unitario > 0),
  UNIQUE (pedido_id, producto_id)
);

CREATE TABLE pedido_historial (
  id integer GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  pedido_id integer NOT NULL REFERENCES pedidos (id) ON DELETE CASCADE,
  estado varchar(20) NOT NULL,
  fecha timestamptz NOT NULL DEFAULT now()
);

INSERT INTO cooperativas (nombre) VALUES
  ('Cooperativa del Valle'),
  ('Cooperativa Sierra');

INSERT INTO productos (cooperativa_id, nombre, precio, stock) VALUES
  (1, 'Queso artesanal', 1250.00, 12),
  (1, 'Miel de monte', 980.00, 0),
  (1, 'Dulce de leche', 750.00, 8),
  (2, 'Aceite de oliva', 2100.00, 6),
  (2, 'Harina integral', 540.00, 15),
  (2, 'Tomates secos', 1650.00, 4);

COMMIT;
