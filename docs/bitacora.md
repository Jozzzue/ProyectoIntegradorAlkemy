# Bitácora de decisiones

## 2026-12-04 · Reparto de roles y backlog

- **Quién:** Jozzzue.
- **Herramienta:** Copilot SDK en VS Code, GitHub CLI y GitHub Projects.
- **Prompt (resumido o link a la skill):** identificar los usuarios reales del equipo, repartir los 14 issues y asignar responsabilidades sin inventar cuentas.
- **Qué propuso la IA:** usar los logins verificados y reflejar el reparto acordado en el plan y en GitHub.
- **Decisión:** 🟡 ajustado. Aceptado para Jozzzue y leo2296; LeoSaracco conserva `write` por decisión confirmada del equipo.
- **Por qué:** Jozzzue y leo2296 aparecen como colaboradores aceptados. GitHub no permite asignar permiso de lectura a un colaborador de un repositorio personal; el equipo autorizó continuar con `write`.
- **Cómo lo verificamos:** la API de colaboradores y la lista de invitaciones; los 14 issues quedaron en el proyecto, inicialmente en Por hacer, con los responsables reales indicados en el plan.

## 2026-12-04 · Estructura base sin lógica de negocio

- **Quién:** Jozzzue.
- **Herramienta:** Copilot SDK en VS Code, npm, Vitest, Supertest y Testing Library.
- **Prompt (resumido o link a la skill):** crear la base de api/ y web/ con scripts uniformes, lint estricto y tests mínimos, sin implementar RF1–RF5.
- **Qué propuso la IA:** API Express con un endpoint de salud para humo; web React con Redux Toolkit y un test de render; locks reproducibles y `.env.example` sin valores.
- **Decisión:** 🟢 aceptado.
- **Por qué:** permite iniciar el trabajo paralelo con comandos y herramientas acordados, sin adelantar reglas de negocio.
- **Cómo lo verificamos:** `npm ci`, `npm test`, `npm run lint` y `npm run build` pasaron en ambas carpetas; el PR #15 fue integrado.

## 2026-12-04 · CI (#12) y protección de master

- **Quién:** Jozzzue.
- **Herramienta:** Copilot SDK en VS Code, GitHub CLI, GitHub Actions y GitHub REST API.
- **Prompt (resumido o link a la skill):** ejecutar lint, tests y build para api/web en PRs y proteger la rama principal con checks obligatorios.
- **Qué propuso la IA:** jobs separados `api` y `web`, permisos mínimos, una aprobación obligatoria y checks requeridos con la rama actualizada.
- **Decisión:** 🟡 ajustado. El repo privado no permitía activar la protección con el plan disponible; Jozzzue autorizó hacerlo público. Se aceptó expresamente que LeoSaracco conserve `write`; la protección estricta se aplica también a administradores.
- **Por qué:** habilitar las reglas de protección pedidas sin cambiar a un plan de pago; la visibilidad pública fue autorizada de forma explícita.
- **Cómo lo verificamos:** el PR #16 pasó ambos jobs y se integró; la API confirma aprobación obligatoria, checks `api`/`web`, rama al día, admins incluidos, sin force-push ni borrado. Se activaron secret scanning y push protection. En el PR descartable #17, `api` pasó, `web` falló y GitHub informó el merge bloqueado; se cerró sin integrar.

## 2026-12-05 · PostgreSQL local y de pruebas (#19)

- **Quién:** Jozzzue.
- **Herramienta:** Copilot SDK en VS Code, PostgreSQL, npm, Vitest y GitHub Actions.
- **Prompt (resumido o link a la skill):** preparar una base PostgreSQL local y otra aislada para pruebas, con reset seguro y configuración en CI.
- **Qué propuso la IA:** esquema y semillas de desarrollo, un `db:reset` limitado a localhost, `DATABASE_URL_TEST` separada y conexión de CI a la base de pruebas.
- **Decisión:** 🟢 aceptado.
- **Por qué:** las pruebas necesitan datos reales de PostgreSQL, pero no deben compartir ni destruir la base local.
- **Cómo lo verificamos:** el PR #20 registra tests, lint y build de API; el script `db:reset` valida el host local y la suite de pruebas exige una URL de test distinta de la URL de desarrollo.

## 2026-12-05 · Autenticación con scrypt y JWT (#2)

- **Quién:** Jozzzue.
- **Herramienta:** Copilot SDK en VS Code, Node.js, PostgreSQL, Vitest y Supertest.
- **Prompt (resumido o link a la skill):** implementar login para comprador y cooperativa, con contraseña almacenada de forma segura, token firmado y middleware de rol.
- **Qué propuso la IA:** hashes `scrypt` con sal aleatoria, comparación de tiempo constante, JWT HS256 con vigencia de ocho horas y tests de integración.
- **Decisión:** 🟢 aceptado.
- **Por qué:** permite autenticar los dos roles sin guardar contraseñas en texto plano y limita los datos accesibles por token.
- **Cómo lo verificamos:** el PR #22 registra 28 tests, lint, build y `npm audit` sin vulnerabilidades; una prueba de mutación sustituyó `jwt.verify` por `jwt.decode` y falló el test de firma incorrecta.

## 2026-12-05 · Contrato OpenAPI para login, productos y pedidos (#21)

- **Quién:** Jozzzue.
- **Herramienta:** Copilot SDK en VS Code, GitHub CLI y revisión manual de `docs/openapi.yaml`.
- **Prompt (resumido o link a la skill):** completar el contrato consumido por el front, documentando cuerpos, respuestas, roles y errores antes de implementar los flujos.
- **Qué propuso la IA:** documentar login, productos, creación/listado de pedidos, transiciones de estado y ventas; propuso registrar como decisiones de dominio cuándo descontar stock y qué fecha define el mes de venta.
- **Decisión:** 🟢 aceptado tras confirmar las reglas durante #6 y #10: el stock se descuenta al crear/confirmar el pedido dentro de la transacción; solo cuentan pedidos entregados y el mes usa la fecha del historial de entrega en `America/Argentina/Jujuy`.
- **Por qué:** `docs/openapi.yaml` es el contrato compartido entre API y web; las reglas precisas evitan interpretaciones diferentes sobre inventario y ventas.
- **Cómo lo verificamos:** el PR #21 dejó las decisiones marcadas para confirmación; los tests de integración de #6 verificaron el descuento transaccional y los de #10 probaron estado entregado, precio histórico y límites de mes en Jujuy.

## 2026-12-06 · ABM de productos (#4)

- **Quién:** Jozzzue (tech lead, back y DevOps).
- **Herramienta:** agente de terminal de Copilot SDK en VS Code, modelo GPT 6 Luna en modo Standard, con las skills `/nuevo-endpoint` y `/plan`.
- **Prompt (resumido o link a la skill):** ejecutar `/plan /nuevo-endpoint` con las reglas del issue #4 ya decididas por el equipo: límites de precio y stock, obtención del `cooperativaId` desde el token, baja lógica, 404 igual para producto ajeno, inexistente o dado de baja y SQL parametrizado.
- **Qué propuso la IA:** implementar por capas las rutas, el controlador, el servicio y las validaciones para POST, PATCH, DELETE y GET `/productos`; una suite de integración contra PostgreSQL real con 104 tests y helpers compartidos de autenticación en `tests/helpers/auth.ts`.
- **Decisión:** 🟢 aceptado.
- **Por qué:** cumple los cuatro criterios del issue y no agrega dependencias.
- **Qué corrigió o completó el agente en el camino:** agregó la respuesta 400 para DELETE con `:id` inválido y los límites de los campos al contrato en `docs/openapi.yaml`; también corrigió el tipado de los parámetros de ruta después de un fallo inicial de build.
- **Decisión del equipo (y no de la IA):** cualquier sesión puede leer el catálogo de cualquier cooperativa, porque así funciona la vista del comprador.
- **Cómo lo verificamos:** la API pasó `npm test` con 104 tests, lint y build; en la prueba de romper, quitar `AND cooperativa_id` hizo que PATCH devolviera 200 para un producto ajeno y el test correspondiente falló; también se realizó una prueba manual con Postman. El PR #23 sí recibió una revisión humana aprobada; el flujo posterior a la salida de leo2296 quedó registrado en la entrada del 2026-12-07.

## 2026-12-07 · Equipo individual y revisión de PRs

- **Quién:** Jozzzue.
- **Herramienta:** GitHub CLI y GitHub REST API. No consta en el registro si Copilot se usó específicamente para esta decisión.
- **Prompt (resumido o link a la skill):** registrar la salida de leo2296, reasignar los issues a Jozzzue y conservar PR y CI obligatorios, reemplazando la aprobación que ya no puede dar otro integrante por autorrevisión y revisión asistida por IA.
- **Qué propuso la IA:** no hay una propuesta de IA registrada para esta decisión; no se le atribuye una.
- **Decisión:** 🟡 ajustado. leo2296 dejó el equipo y los issues quedaron asignados a Jozzzue. La protección de `master` requiere PR, cero aprobaciones, checks `api` y `web` con la rama al día y conversaciones resueltas, también para administradores. El profesor LeoSaracco conserva permiso `write` como observador.
- **Por qué:** con una sola persona, el autor no puede aprobar su propio PR; exigir una aprobación habría impedido mergear. Se mantiene el flujo por PR y CI. La revisión humana independiente se pierde y no se presenta la revisión por IA como equivalente; se compensa con checklist de autorrevisión y revisión asistida por IA registrada en un comentario, con un veredicto por observación (🟢 correcto, 🟡 discutible o 🔴 incorrecto). Jozzzue evalúa las observaciones y hace el merge.
- **Cómo lo verificamos:** GitHub devolvió HTTP 422 al primer `PUT` de protección porque la API no acepta `contexts` y `checks` juntos; el PR #24 registra la corrección del payload y la verificación posterior de la protección, la salida de leo2296, las asignaciones y el permiso `write` de LeoSaracco. No se conservó el comando exacto de consulta.

## 2026-12-07 · Creación de pedidos (#6)

- **Quién:** Jozzzue (tech lead y responsable del issue).
- **Herramienta:** Copilot SDK en VS Code, GitHub CLI, npm, Vitest, Supertest y PostgreSQL de pruebas.
- **Prompt (resumido o link a la skill):** implementar POST `/pedidos` para compradores, descontar stock dentro de una transacción, crear esquema y pruebas de integración, sin tocar el front ni los issues #8 y #10.
- **Qué propuso la IA:** agregar las tablas `pedidos`, `pedido_items` y `pedido_historial`; reutilizar autenticación y rol; calcular importes en centavos enteros; bloquear productos ordenados por ID; y cubrir límites, permisos, rollback y compras concurrentes.
- **Decisión:** 🟢 aceptado. Se aplicó la decisión del equipo de descontar el stock al crear el pedido.
- **Por qué:** la operación debe guardar pedido, items, historial y cambios de inventario de forma atómica; el bloqueo ordenado evita sobreventa y deadlocks entre compras simultáneas.
- **Qué se corrigió durante el trabajo:** la primera versión comprobaba todo el stock antes de escribir, lo que no ejercitaba el rollback parcial pedido. Se cambió a validar y descontar cada producto bloqueado dentro de la transacción, de modo que un faltante posterior obliga a revertir también los descuentos anteriores y el pedido. La revisión del contrato encontró que también faltaba `maximum` para `cantidad`; se informó y se confirmó antes de actualizar OpenAPI.
- **Contrato:** se actualizaron los máximos de `cooperativaId`, `productoId` y `cantidad` a 2147483647, la descripción de descuento transaccional y la respuesta 500 genérica para POST `/pedidos`.
- **Cómo lo verificamos:** `npm ci`, `npm run db:reset`, `npm test` (147 tests), `npm run lint` y `npm run build` pasaron en `api/`. La prueba de romper movió el descuento a `pool.query` fuera de la transacción después de confirmar el pedido; falló `revierte el pedido y todos los descuentos si un item posterior no tiene stock`, porque esperaba stock 4 y encontró 2. Se revirtió la mutación y se confirmó que ese test pasa con el descuento dentro de la transacción.

## 2026-12-07 · Cambio de estado y listado de pedidos (#8)

- **Quién:** Jozzzue, responsable del issue, con asistencia de Copilot SDK en VS Code.
- **Herramienta:** Copilot SDK en VS Code, Vitest, Supertest y PostgreSQL de pruebas.
- **Prompt (resumido o link a la skill):** implementar el cambio de estado restringido a cooperativas y el listado paginado con alcance por rol, integrando pruebas reales y sin agregar dependencias.
- **Qué propuso la IA:** bloquear el pedido con `FOR UPDATE`, guardar transición e historial en una transacción y cargar items e historial por lotes para evitar N+1 en el listado.
- **Decisión:** 🟢 aceptado.
- **Por qué:** conserva el aislamiento por cooperativa y la máquina de estados, y entrega pedidos completos con fechas ISO y orden estable.
- **Contrato:** se documentó el máximo entero del `id` de la ruta, que el listado solo acepta `pagina` y `estado`, y las respuestas 500 genéricas para ambas rutas.
- **Cómo lo verificamos:** `npm test` pasó con 172 tests; `npm run lint` y `npm run build` pasaron en `api/`. No se agregaron dependencias.

## 2026-12-07 · Ventas por producto y mes (#10)

- **Quién:** Jozzzue, responsable del issue, con asistencia de Copilot SDK en VS Code.
- **Herramienta:** Copilot SDK en VS Code, Vitest, Supertest y PostgreSQL de pruebas.
- **Prompt (resumido o link a la skill):** implementar GET `/ventas` para cooperativas, usando los pedidos entregados y el precio histórico de sus items, con agregación mensual en `America/Argentina/Jujuy`.
- **Qué propuso la IA:** agregar la ruta protegida por rol, una consulta SQL parametrizada de agregación y pruebas de integración para permisos, aislamiento, precios históricos y límite de mes.
- **Decisión:** 🟢 aceptado. La definición de venta como pedido entregado y el cálculo de mes con la fecha del historial en Jujuy quedan confirmados en OpenAPI.
- **Por qué:** refleja únicamente ventas efectivamente entregadas, mantiene el aislamiento por cooperativa y conserva los importes históricos aunque cambie o se dé de baja el producto.
- **Cómo lo verificamos:** `npm test` pasó con 180 tests contra PostgreSQL; `npm run lint` y `npm run build` también pasaron en `api/`. No se agregaron dependencias.

## 2026-12-07 · Login web por rol (#3)

- **Quién:** Jozzzue, responsable del issue, con asistencia de Copilot SDK en VS Code.
- **Herramienta:** React, Redux Toolkit, React Router, Vitest, Testing Library y GitHub CLI.
- **Prompt (resumido o link a la skill):** implementar el login mobile-first por rol, el cliente HTTP compartido, protección de rutas y la base de las vistas para compradores y cooperativas.
- **Qué propuso la IA:** guardar la sesión en Redux con persistencia de pestaña, adjuntar JWT en `fetch`, mostrar los errores del contrato y proteger las rutas según rol; agregar CORS mínimo para Vite local.
- **Decisión:** 🟢 aceptado. Se agregó `react-router-dom@7.18.7` y no se incorporaron librerías de UI/CSS.
- **Por qué:** permite ingresar desde el celular y llegar al catálogo o a productos según el rol, manteniendo el contrato de la API.
- **Contrato:** el cliente usa `VITE_API_URL` (por defecto `http://localhost:3000`); CORS acepta el origen local `http://localhost:5173`.
- **Cómo lo verificamos:** `web/`: 9 tests, lint y build pasaron; `api/`: 182 tests, lint y build pasaron; `npm audit` reportó cero vulnerabilidades. El CI del PR #28 pasó antes del merge.

## 2026-12-07 · Catálogo y gestión de productos (#5)

- **Quién:** Jozzzue, responsable del issue, con asistencia de Copilot SDK en VS Code.
- **Herramienta:** React 19, TypeScript, Redux Toolkit, Vitest y Testing Library.
- **Prompt (resumido o link a la skill):** implementar el catálogo para compradores y el alta, edición y baja lógica para cooperativas, según el contrato de productos.
- **Qué propuso la IA:** un slice con thunks para las cuatro operaciones, vistas mobile-first con validación y pruebas de los estados y flujos principales.
- **Decisión:** 🟢 aceptado, sin agregar dependencias. La baja se confirma en un diálogo accesible y la respuesta 204 se maneja sin leer JSON.
- **Por qué:** compradores y cooperativas necesitan consultar y administrar productos en una interfaz usable desde el celular, sin apartarse del contrato de API.
- **Contrato:** se consumen GET `/productos` con cooperativa y página, POST, PATCH y DELETE según `docs/openapi.yaml`.
- **Cómo lo verificamos:** en `web/`, `npm test` pasó con 17 tests; `npm run lint` y `npm run build` también pasaron. El CI del PR #29 pasó antes del merge.

## 2026-12-07 · Carrito y confirmación del pedido (#7)

- **Quién:** Jozzzue, responsable del issue, con asistencia de Copilot SDK en VS Code.
- **Herramienta:** React 19, TypeScript estricto, Redux Toolkit, Vitest, Testing Library, npm y GitHub CLI.
- **Prompt (resumido o link a la skill):** implementar el carrito del comprador y confirmar pedidos con los límites de stock, una cooperativa por pedido y el contrato existente de `POST /pedidos`.
- **Qué propuso la IA:** guardar el carrito y el estado de envío en Redux; solicitar confirmación antes de reemplazar artículos de otra cooperativa; preservar los ítems ante errores y actualizar el catálogo tras una respuesta 201.
- **Decisión:** 🟢 aceptado, sin agregar dependencias. Se muestra un mensaje específico para el conflicto de stock 409 y el ID del pedido confirmado.
- **Por qué:** evita mezclar cooperativas, no permite superar el stock visible y deja al comprador ajustar el carrito cuando la API rechaza una cantidad.
- **Contrato:** se envía `cooperativaId` con `{ productoId, cantidad }[]`; la confirmación usa el `id` devuelto por `POST /pedidos`.
- **Cómo lo verificamos:** `web/`: `npm test` pasó con 21 tests; `npm run lint` y `npm run build` también pasaron. El CI del PR #30 pasó antes del merge.

## 2026-12-07 · Bandeja de pedidos de la cooperativa (#9)

- **Quién:** Jozzzue, responsable del issue, con asistencia de Copilot SDK en VS Code.
- **Herramienta:** React 19, TypeScript estricto, Redux Toolkit, Vitest, Testing Library y GitHub CLI.
- **Prompt (resumido o link a la skill):** implementar la bandeja paginada y filtrable de la cooperativa, con acciones secuenciales de estado y uso mobile-first, sin agregar dependencias.
- **Qué propuso la IA:** un slice con thunks para listar y cambiar el estado, rutas protegidas y navegación entre productos y pedidos; pruebas de permisos, transiciones, errores y ancho móvil.
- **Decisión:** 🟢 aceptado, sin cambios de contrato ni dependencias.
- **Por qué:** la API obtiene el alcance de la cooperativa desde el token y solo admite las transiciones recibido → preparado → entregado.
- **Contrato:** se consume `GET /pedidos` con paginación y filtro opcional, y `PATCH /pedidos/{id}/estado` según `docs/openapi.yaml`.
- **Cómo lo verificamos:** en `web/`, `npm test` pasó con 29 tests; `npm run lint` y `npm run build` también pasaron. El CI del PR #31 pasó antes del merge.

## 2026-12-07 · Panel de ventas de la cooperativa (#11)

- **Quién:** Jozzzue, responsable del issue, con asistencia de Copilot SDK en VS Code.
- **Herramienta:** React 19, TypeScript estricto, Redux Toolkit, Vitest, Testing Library y GitHub CLI.
- **Prompt (resumido o link a la skill):** implementar el panel de ventas para cooperativas conforme a GET `/ventas`, con filtro mensual, resumen recaudado y diseño legible en celular, sin dependencias nuevas.
- **Qué propuso la IA:** agregar un slice con thunk, una ruta exclusiva para cooperativas y tarjetas apiladas con estados de carga, error y vacío; probar datos, filtros, acceso por rol y viewport móvil.
- **Decisión:** 🟢 aceptado, con tarjetas apiladas y total recaudado actualizado según el mes seleccionado.
- **Por qué:** conserva la legibilidad a 360 px y permite consultar la recaudación mensual sin alterar el contrato existente.
- **Contrato:** se consume GET `/ventas`, que devuelve filas agrupadas por mes y producto con unidades e importe en ARS.
- **Cómo lo verificamos:** en `web/`, `npm test` pasó con 35 tests; `npm run lint` y `npm run build` también pasaron. No se agregaron dependencias y el CI del PR #32 pasó antes del merge.

## 2026-12-08 · Uso de `/nuevo-endpoint` en la revisión de ventas

- **Quién:** Jozzzue.
- **Herramienta:** Copilot SDK en VS Code, Vitest, Supertest y PostgreSQL de pruebas.
- **Prompt (resumido o link a la skill):** `.agents/skills/nuevo-endpoint/SKILL.md`; contrastar por capas la ruta existente `GET /ventas` con `docs/openapi.yaml` y sus tests.
- **Qué propuso la IA:** verificar autenticación/rol, parámetros permitidos, códigos de error, agregación mensual, aislamiento y formato numérico antes de recomendar cambios.
- **Decisión:** 🟢 aceptado. No se encontró discrepancia que requiriera modificar el endpoint o el contrato.
- **Por qué:** la ruta, el controlador, el servicio y el contrato coinciden; el servicio convierte `numeric` a número y no acepta filtros no documentados.
- **Cómo lo verificamos:** `api/`: `npm test -- tests/ventas.test.ts` pasó con 8 tests; el test comprueba el importe y las unidades como `number`.

## 2026-12-08 · Uso de `/debug-error` ante el build histórico de #4

- **Quién:** Jozzzue.
- **Herramienta:** Copilot SDK en VS Code y TypeScript.
- **Prompt (resumido o link a la skill):** `.agents/skills/debug-error/SKILL.md`; revisar el fallo de build por tipado de parámetros de ruta que quedó registrado para #4.
- **Qué propuso la IA:** la skill exige el error y stack trace completos, además de un test que reproduzca el fallo antes de proponer un fix.
- **Decisión:** 🟡 ajustado. No se reconstruyó el diagnóstico ni se propuso otro fix porque el repositorio no conserva el stack trace ni el estado fallido original.
- **Por qué:** inventar detalles de un error histórico sería menos fiable que registrar el límite de evidencia; el issue actual es solo documental.
- **Cómo lo verificamos:** `api/`: `npm run build` pasó con el tipado actual. Esto confirma el estado presente y no se presenta como reproducción del fallo original.

## 2026-12-08 · Evaluación con `/refactor-seguro`

- **Quién:** Jozzzue.
- **Herramienta:** Copilot SDK en VS Code, TypeScript, Vitest y Supertest.
- **Prompt (resumido o link a la skill):** `.agents/skills/refactor-seguro/SKILL.md`; evaluar `api/src/servicios/ventas.ts` y su cobertura de tests en busca de un refactor con beneficio claro y comportamiento idéntico.
- **Qué propuso la IA:** aplicar el requisito de cobertura existente y conservar firmas y contrato; no se identificó un cambio de estructura necesario para este issue.
- **Decisión:** 🟢 aceptado. No se modificó código para evitar un refactor artificial fuera del alcance documental acordado.
- **Por qué:** el servicio es breve, sus conversiones y consulta son explícitas, y las pruebas cubren resultados, límites de mes y aislamiento.
- **Cómo lo verificamos:** pasaron los 8 tests de `api/tests/ventas.test.ts` y `npm run build` en `api/`.

## 2026-12-08 · README verificado y OpenAPI actualizado (#13)

- **Quién:** Jozzzue, con asistencia de Copilot SDK en VS Code.
- **Herramientas:** Git, Node.js, npm, PostgreSQL 18, Vitest y revisión estructural de OpenAPI.
- **Prompt (resumido o link a la skill):** clonar `feature/13-readme-openapi` en una carpeta temporal limpia, seguir la guía de instalación sin consultar los `.env` del repositorio original y contrastar el contrato/documentación con la implementación.
- **Qué se corrigió en `docs/openapi.yaml`:** se documentaron `GET /health` y los preflight `OPTIONS` que responde el middleware CORS; se precisaron límites de los campos del login, identificadores, cantidades e importes; se verificaron los métodos de las siete rutas y que todas las referencias a esquemas y respuestas resuelvan.
- **Qué se documentó con TSDoc:** propósito, parámetros y retornos de las funciones de validación y manejo de login, pedidos/productos/ventas, servicios de negocio, middlewares y funciones/thunks relevantes de los slices del store web. No se cambiaron firmas ni comportamiento.
- **Prueba limpia y ajustes:** `npm ci` pasó en `api/` y `web/`; se copiaron ambas plantillas `.env.example`, se configuraron valores temporales y `npm run db:reset` recreó la base de desarrollo. La instancia PostgreSQL ya instalada en el puerto 5432 solicitó una contraseña; para no consultar los `.env` originales, se creó un clúster aislado y descartable en el puerto 55432 con las bases `feria_andina_integrador` y `feria_andina_test`. Se añadió al README que, si se usa otro puerto local, hay que reemplazar `5432` en las URLs.
- **Validación OpenAPI:** PyYAML no estaba instalado. No se agregó una dependencia; se revisó el documento completo y un chequeo estructural confirmó las siete rutas, sus métodos implementados y todas las referencias a componentes.
- **Fallo observado y resolución:** la primera ejecución de `npm test` en `web/`, simultánea con los comandos pesados de ambas carpetas, agotó el timeout de cinco segundos de una prueba de catálogo. La prueba aislada pasó y la suite completa, ejecutada sin esos procesos concurrentes, pasó sin cambios de código.
- **Cómo lo verificamos:** en el clon temporal, `api/` pasó 182 tests, lint y build; `web/` pasó 35 tests, lint y build. `npm run start:dev` respondió en ambas aplicaciones: API `/health` HTTP 200, `/login` HTTP 200 para comprador y cooperativa, preflight HTTP 204 y web HTTP 200. No se imprimieron tokens ni se agregaron dependencias.
