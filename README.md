# Feria Andina

Feria Andina es una aplicación web para que las cooperativas publiquen productos y gestionen pedidos, y para que los compradores exploren el catálogo y confirmen pedidos. El repositorio contiene una API REST y una aplicación web independientes.

## Requisitos previos

- Node.js 24 o superior y npm.
- PostgreSQL local en ejecución y las herramientas cliente (`psql`) disponibles en `PATH`.
- Git.

## Preparar el proyecto

Cloná el repositorio y entrá a la carpeta:

```powershell
git clone https://github.com/Jozzzue/ProyectoIntegradorAlkemy.git
cd ProyectoIntegradorAlkemy
```

### Configurar PostgreSQL

Conectate a PostgreSQL como un usuario administrador local:

```powershell
psql -U postgres -d postgres
```

En el prompt de `psql`, creá un usuario de desarrollo y las dos bases separadas para la aplicación y sus pruebas. Reemplazá `TU_CLAVE_LOCAL` por una clave local de tu elección:

```sql
CREATE ROLE feria_andina_local LOGIN PASSWORD 'TU_CLAVE_LOCAL';
CREATE DATABASE feria_andina_integrador OWNER feria_andina_local;
CREATE DATABASE feria_andina_test OWNER feria_andina_local;
\q
```

Copiá las plantillas y completá las variables locales. No uses credenciales reales ni compartas los archivos `.env`:

```powershell
Copy-Item api\.env.example api\.env
Copy-Item web\.env.example web\.env
```

En `api\.env`, configurá:

```dotenv
PORT=3000
DATABASE_URL=postgresql://feria_andina_local:TU_CLAVE_LOCAL@localhost:5432/feria_andina_integrador
DATABASE_URL_TEST=postgresql://feria_andina_local:TU_CLAVE_LOCAL@localhost:5432/feria_andina_test
JWT_SECRET=clave-local-no-compartir-32-caracteres
```

En `web\.env`, configurá la URL local de la API:

```dotenv
VITE_API_URL=http://localhost:3000
```

Si PostgreSQL escucha en otro puerto, reemplazá `5432` por ese puerto en ambas URLs. Si tu clave contiene caracteres especiales, codificalos para usarlos en una URL de conexión. `DATABASE_URL_TEST` debe apuntar a una base distinta de `DATABASE_URL`.

### Instalar dependencias y preparar los datos

En una terminal, instalá y prepará la API:

```powershell
cd api
npm ci
npm run db:reset
npm run start:dev
```

`db:reset` recrea el esquema y los productos de demostración en la base indicada por `DATABASE_URL`. Solo permite ejecutarse contra `localhost` y elimina los datos que haya en esa base; no lo ejecutes sobre datos que quieras conservar.

En otra terminal, desde la raíz del repositorio, instalá e iniciá la web:

```powershell
cd web
npm ci
npm run start:dev
```

La API escucha en `http://localhost:3000`; la web muestra en la terminal su URL local (por defecto `http://localhost:5173`). La API debe estar activa para usar la aplicación.

### Usuarios de demostración

`npm run db:reset` genera estos usuarios con contraseñas exclusivamente de desarrollo:

| Rol | Correo | Contraseña |
|---|---|---|
| Cooperativa 1 | `cooperativa1@example.invalid` | `NO-REAL-DEV-PASSWORD-COOPERATIVA-1` |
| Cooperativa 2 | `cooperativa2@example.invalid` | `NO-REAL-DEV-PASSWORD-COOPERATIVA-2` |
| Comprador | `comprador@example.invalid` | `NO-REAL-DEV-PASSWORD-COMPRADOR` |

Son credenciales ficticias creadas por el script; no las reutilices fuera del entorno local.

## Verificación

Ejecutá cada grupo de comandos desde su carpeta:

```powershell
cd api
npm test
npm run lint
npm run build
```

```powershell
cd web
npm test
npm run lint
npm run build
```

La suite de la API utiliza PostgreSQL: configurá `DATABASE_URL_TEST` con una base local separada de `DATABASE_URL`. `npm run db:reset` prepara la base de desarrollo, no la base de pruebas.

Para comprobar la salud de la API, visitá `http://localhost:3000/health`; debe responder `200` con `{"status":"ok"}`.

## Estructura del repositorio

```text
api/
  scripts/      reset seguro de la base local
  sql/          esquema y datos iniciales
  src/          rutas, controladores, servicios y middlewares
  tests/        pruebas de integración
web/
  src/          aplicación React, cliente HTTP y store Redux
docs/
  openapi.yaml  contrato de la API
  bitacora.md   decisiones y verificaciones
  plan.md       backlog y acuerdos del proyecto
```

## Próximos pasos

Fuera del MVP quedan los pagos en línea, los envíos con seguimiento, las notificaciones, una aplicación nativa y el auto-registro de compradores.
