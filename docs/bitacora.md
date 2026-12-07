# Bitácora de decisiones

## 2026-12-04 — Reparto de roles y backlog

- **Quién:** Jozzzue.
- **Herramienta:** Copilot SDK en VS Code, GitHub CLI y GitHub Projects.
- **Prompt resumido:** identificar los usuarios reales del equipo, repartir los 14 issues y asignar responsabilidades sin inventar cuentas.
- **Qué propuso la IA:** usar los logins verificados y reflejar el reparto acordado en el plan y en GitHub.
- **Decisión:** Aceptado para Jozzzue y leo2296; ajustado para LeoSaracco, que conserva `write` por decisión confirmada del equipo.
- **Por qué:** Jozzzue y leo2296 aparecen como colaboradores aceptados. GitHub no permite asignar permiso de lectura a un colaborador de un repositorio personal; el equipo autorizó continuar con `write`.
- **Cómo lo verificamos:** la API de colaboradores y la lista de invitaciones; los 14 issues quedaron en el proyecto, inicialmente en Por hacer, con los responsables reales indicados en el plan.

## 2026-12-04 — Estructura base sin lógica de negocio

- **Quién:** Jozzzue.
- **Herramienta:** Copilot SDK en VS Code, npm, Vitest, Supertest y Testing Library.
- **Prompt resumido:** crear la base de api/ y web/ con scripts uniformes, lint estricto y tests mínimos, sin implementar RF1–RF5.
- **Qué propuso la IA:** API Express con un endpoint de salud para humo; web React con Redux Toolkit y un test de render; locks reproducibles y `.env.example` sin valores.
- **Decisión:** Aceptado.
- **Por qué:** permite iniciar el trabajo paralelo con comandos y herramientas acordados, sin adelantar reglas de negocio.
- **Cómo lo verificamos:** `npm ci`, `npm test`, `npm run lint` y `npm run build` pasaron en ambas carpetas; el PR #15 fue integrado.

## 2026-12-04 — CI y protección de master

- **Quién:** Jozzzue.
- **Herramienta:** Copilot SDK en VS Code, GitHub CLI, GitHub Actions y GitHub REST API.
- **Prompt resumido:** ejecutar lint, tests y build para api/web en PRs y proteger la rama principal con checks obligatorios.
- **Qué propuso la IA:** jobs separados `api` y `web`, permisos mínimos, una aprobación obligatoria y checks requeridos con la rama actualizada.
- **Decisión:** Ajustado: el repo privado no permitía activar la protección con el plan disponible; Jozzzue autorizó hacerlo público. Se aceptó expresamente que LeoSaracco conserve `write`; la protección estricta se aplica también a administradores.
- **Por qué:** habilitar las reglas de protección pedidas sin cambiar a un plan de pago; la visibilidad pública fue autorizada de forma explícita.
- **Cómo lo verificamos:** el PR #16 pasó ambos jobs y se integró; la API confirma aprobación obligatoria, checks `api`/`web`, rama al día, admins incluidos, sin force-push ni borrado. Se activaron secret scanning y push protection. En el PR descartable #17, `api` pasó, `web` falló y GitHub informó el merge bloqueado; se cerró sin integrar.

## 2026-12-06 — ABM de productos (#4)

- **Quién:** Jozzzue (tech lead, back y DevOps).
- **Herramienta:** agente de terminal de Copilot SDK en VS Code, modelo GPT 6 Luna en modo Standard, con las skills `/nuevo-endpoint` y `/plan`.
- **Prompt resumido:** ejecutar `/plan /nuevo-endpoint` con las reglas del issue #4 ya decididas por el equipo: límites de precio y stock, obtención del `cooperativaId` desde el token, baja lógica, 404 igual para producto ajeno, inexistente o dado de baja y SQL parametrizado.
- **Qué propuso la IA:** implementar por capas las rutas, el controlador, el servicio y las validaciones para POST, PATCH, DELETE y GET `/productos`; una suite de integración contra PostgreSQL real con 104 tests y helpers compartidos de autenticación en `tests/helpers/auth.ts`.
- **Decisión:** 🟢 Aceptado.
- **Por qué:** cumple los cuatro criterios del issue y no agrega dependencias.
- **Qué corrigió o completó el agente en el camino:** agregó la respuesta 400 para DELETE con `:id` inválido y los límites de los campos al contrato en `docs/openapi.yaml`; también corrigió el tipado de los parámetros de ruta después de un fallo inicial de build.
- **Decisión del equipo (y no de la IA):** cualquier sesión puede leer el catálogo de cualquier cooperativa, porque así funciona la vista del comprador.
- **Cómo lo verificamos:** la API pasó `npm test` con 104 tests, lint y build; en la prueba de romper, quitar `AND cooperativa_id` hizo que PATCH devolviera 200 para un producto ajeno y el test correspondiente falló; también se realizó una prueba manual con Postman. La revisión humana prevista no se realizó; la nueva forma de revisión queda registrada en la entrada del 2026-12-07.

## 2026-12-07 — Equipo individual y revisión de PRs

- **Quién:** Jozzzue.
- **Herramienta:** GitHub REST API para la protección de `master`; Copilot es la herramienta de IA principal del proyecto (modelo GPT 6 Luna en Standard). ⚠️ COMPLETAR: confirmar si Copilot y ese modelo se usaron específicamente para esta decisión.
- **Prompt resumido:** registrar la salida de leo2296, reasignar los issues a Jozzzue y conservar PR y CI obligatorios, reemplazando la aprobación que ya no puede dar otro integrante por autorrevisión y revisión asistida por IA.
- **Qué propuso la IA:** ⚠️ COMPLETAR: no quedó registrado qué propuso Copilot antes de aplicar estos cambios, ni si hubo una propuesta de IA.
- **Decisión:** 🟢 Aceptado. leo2296 dejó el equipo y los issues quedaron asignados a Jozzzue. La protección de `master` requiere PR, cero aprobaciones, checks `api` y `web` con la rama al día y conversaciones resueltas, también para administradores. El profesor LeoSaracco conserva permiso `write` como observador.
- **Por qué:** con una sola persona, el autor no puede aprobar su propio PR; exigir una aprobación habría impedido mergear. Se mantiene el flujo por PR y CI. La revisión humana independiente se pierde y no se presenta la revisión por IA como equivalente; se compensa con checklist de autorrevisión y revisión asistida por IA registrada en un comentario, con un veredicto por observación (🟢 correcto, 🟡 discutible o 🔴 incorrecto). Jozzzue evalúa las observaciones y hace el merge.
- **Cómo lo verificamos:** GitHub devolvió HTTP 422 al primer `PUT` de protección porque la API no acepta `contexts` y `checks` juntos; se corrigió el payload. Después se verificaron los cambios de protección, la salida de leo2296, la asignación de issues y el permiso `write` de LeoSaracco. ⚠️ COMPLETAR: agregar el comando/endpoint y la evidencia exacta de la verificación posterior al PUT corregido.

## 2026-12-07 — Creación de pedidos (#6)

- **Quién:** Jozzzue (tech lead y responsable del issue).
- **Herramienta:** Copilot SDK en VS Code, GitHub CLI, npm, Vitest, Supertest y PostgreSQL de pruebas.
- **Prompt resumido:** implementar POST `/pedidos` para compradores, descontar stock dentro de una transacción, crear esquema y pruebas de integración, sin tocar el front ni los issues #8 y #10.
- **Qué propuso la IA:** agregar las tablas `pedidos`, `pedido_items` y `pedido_historial`; reutilizar autenticación y rol; calcular importes en centavos enteros; bloquear productos ordenados por ID; y cubrir límites, permisos, rollback y compras concurrentes.
- **Decisión:** 🟢 Aceptado. Se aplicó la decisión del equipo de descontar el stock al crear el pedido.
- **Por qué:** la operación debe guardar pedido, items, historial y cambios de inventario de forma atómica; el bloqueo ordenado evita sobreventa y deadlocks entre compras simultáneas.
- **Qué se corrigió durante el trabajo:** la primera versión comprobaba todo el stock antes de escribir, lo que no ejercitaba el rollback parcial pedido. Se cambió a validar y descontar cada producto bloqueado dentro de la transacción, de modo que un faltante posterior obliga a revertir también los descuentos anteriores y el pedido. La revisión del contrato encontró que también faltaba `maximum` para `cantidad`; se informó y se confirmó antes de actualizar OpenAPI.
- **Contrato:** se actualizaron los máximos de `cooperativaId`, `productoId` y `cantidad` a 2147483647, la descripción de descuento transaccional y la respuesta 500 genérica para POST `/pedidos`.
- **Cómo lo verificamos:** `npm ci`, `npm run db:reset`, `npm test` (147 tests), `npm run lint` y `npm run build` pasaron en `api/`. La prueba de romper movió el descuento a `pool.query` fuera de la transacción después de confirmar el pedido; falló `revierte el pedido y todos los descuentos si un item posterior no tiene stock`, porque esperaba stock 4 y encontró 2. Se revirtió la mutación y se confirmó que ese test pasa con el descuento dentro de la transacción.

## 2026-12-07 — Cambio de estado y listado de pedidos (#8)

- **Quién:** Jozzzue, responsable del issue, con asistencia de Copilot SDK en VS Code.
- **Herramienta:** Copilot SDK en VS Code, Vitest, Supertest y PostgreSQL de pruebas.
- **Prompt resumido:** implementar el cambio de estado restringido a cooperativas y el listado paginado con alcance por rol, integrando pruebas reales y sin agregar dependencias.
- **Qué propuso la IA:** bloquear el pedido con `FOR UPDATE`, guardar transición e historial en una transacción y cargar items e historial por lotes para evitar N+1 en el listado.
- **Decisión:** 🟢 Aceptado.
- **Por qué:** conserva el aislamiento por cooperativa y la máquina de estados, y entrega pedidos completos con fechas ISO y orden estable.
- **Contrato:** se documentó el máximo entero del `id` de la ruta, que el listado solo acepta `pagina` y `estado`, y las respuestas 500 genéricas para ambas rutas.
- **Cómo lo verificamos:** `npm test` pasó con 172 tests; `npm run lint` y `npm run build` pasaron en `api/`. No se agregaron dependencias.

## 2026-12-07 — Ventas por producto y mes (#10)

- **Quién:** Jozzzue, responsable del issue, con asistencia de Copilot SDK en VS Code.
- **Herramienta:** Copilot SDK en VS Code, Vitest, Supertest y PostgreSQL de pruebas.
- **Prompt resumido:** implementar GET `/ventas` para cooperativas, usando los pedidos entregados y el precio histórico de sus items, con agregación mensual en `America/Argentina/Jujuy`.
- **Qué propuso la IA:** agregar la ruta protegida por rol, una consulta SQL parametrizada de agregación y pruebas de integración para permisos, aislamiento, precios históricos y límite de mes.
- **Decisión:** Aceptado. La definición de venta como pedido entregado y el cálculo de mes con la fecha del historial en Jujuy quedan confirmados en OpenAPI.
- **Por qué:** refleja únicamente ventas efectivamente entregadas, mantiene el aislamiento por cooperativa y conserva los importes históricos aunque cambie o se dé de baja el producto.
- **Cómo lo verificamos:** `npm test` pasó con 180 tests contra PostgreSQL; `npm run lint` y `npm run build` también pasaron en `api/`. No se agregaron dependencias.

## 2026-12-07 — Login web por rol (#3)

- **Quién:** Jozzzue, responsable del issue, con asistencia de Copilot SDK en VS Code.
- **Herramienta:** React, Redux Toolkit, React Router, Vitest, Testing Library y GitHub CLI.
- **Prompt resumido:** implementar el login mobile-first por rol, el cliente HTTP compartido, protección de rutas y la base de las vistas para compradores y cooperativas.
- **Qué propuso la IA:** guardar la sesión en Redux con persistencia de pestaña, adjuntar JWT en `fetch`, mostrar los errores del contrato y proteger las rutas según rol; agregar CORS mínimo para Vite local.
- **Decisión:** Aceptado. Se agregó `react-router-dom@7.18.7` y no se incorporaron librerías de UI/CSS.
- **Por qué:** permite ingresar desde el celular y llegar al catálogo o a productos según el rol, manteniendo el contrato de la API.
- **Contrato:** el cliente usa `VITE_API_URL` (por defecto `http://localhost:3000`); CORS acepta el origen local `http://localhost:5173`.
- **Cómo lo verificamos:** `web/`: 9 tests, lint y build pasaron; `api/`: 182 tests, lint y build pasaron; `npm audit` reportó cero vulnerabilidades. CI del PR pendiente.

## 2026-12-07 — Catálogo y gestión de productos (#5)

- **Quién:** Jozzzue, responsable del issue, con asistencia de Copilot SDK en VS Code.
- **Herramienta:** React 19, TypeScript, Redux Toolkit, Vitest y Testing Library.
- **Prompt resumido:** implementar el catálogo para compradores y el alta, edición y baja lógica para cooperativas, según el contrato de productos.
- **Qué propuso la IA:** un slice con thunks para las cuatro operaciones, vistas mobile-first con validación y pruebas de los estados y flujos principales.
- **Decisión:** Aceptado, sin agregar dependencias. La baja se confirma en un diálogo accesible y la respuesta 204 se maneja sin leer JSON.
- **Contrato:** se consumen GET `/productos` con cooperativa y página, POST, PATCH y DELETE según `docs/openapi.yaml`.
- **Cómo lo verificamos:** en `web/`, `npm test` pasó con 17 tests; `npm run lint` y `npm run build` también pasaron. CI del PR pendiente.

## 2026-12-07 — Carrito y confirmación del pedido (#7)

- **Quién:** Jozzzue, responsable del issue, con asistencia de Copilot SDK en VS Code.
- **Herramienta:** React 19, TypeScript estricto, Redux Toolkit, Vitest, Testing Library, npm y GitHub CLI.
- **Prompt resumido:** implementar el carrito del comprador y confirmar pedidos con los límites de stock, una cooperativa por pedido y el contrato existente de `POST /pedidos`.
- **Qué propuso la IA:** guardar el carrito y el estado de envío en Redux; solicitar confirmación antes de reemplazar artículos de otra cooperativa; preservar los ítems ante errores y actualizar el catálogo tras una respuesta 201.
- **Decisión:** Aceptado, sin agregar dependencias. Se muestra un mensaje específico para el conflicto de stock 409 y el ID del pedido confirmado.
- **Por qué:** evita mezclar cooperativas, no permite superar el stock visible y deja al comprador ajustar el carrito cuando la API rechaza una cantidad.
- **Contrato:** se envía `cooperativaId` con `{ productoId, cantidad }[]`; la confirmación usa el `id` devuelto por `POST /pedidos`.
- **Cómo lo verificamos:** `web/`: `npm test` pasó con 21 tests; `npm run lint` y `npm run build` también pasaron. CI del PR pendiente.

## 2026-12-07 — Bandeja de pedidos de la cooperativa (#9)

- **Quién:** Jozzzue, responsable del issue, con asistencia de Copilot SDK en VS Code.
- **Herramienta:** React 19, TypeScript estricto, Redux Toolkit, Vitest, Testing Library y GitHub CLI.
- **Prompt resumido:** implementar la bandeja paginada y filtrable de la cooperativa, con acciones secuenciales de estado y uso mobile-first, sin agregar dependencias.
- **Qué propuso la IA:** un slice con thunks para listar y cambiar el estado, rutas protegidas y navegación entre productos y pedidos; pruebas de permisos, transiciones, errores y ancho móvil.
- **Decisión:** Aceptado, sin cambios de contrato ni dependencias.
- **Por qué:** la API obtiene el alcance de la cooperativa desde el token y solo admite las transiciones recibido → preparado → entregado.
- **Contrato:** se consume `GET /pedidos` con paginación y filtro opcional, y `PATCH /pedidos/{id}/estado` según `docs/openapi.yaml`.
- **Cómo lo verificamos:** en `web/`, `npm test` pasó con 29 tests; `npm run lint` y `npm run build` también pasaron. CI del PR pendiente.

## 2026-12-07 — Panel de ventas de la cooperativa (#11)

- **Quién:** Jozzzue, responsable del issue, con asistencia de Copilot SDK en VS Code.
- **Herramienta:** React 19, TypeScript estricto, Redux Toolkit, Vitest, Testing Library y GitHub CLI.
- **Prompt resumido:** implementar el panel de ventas para cooperativas conforme a GET `/ventas`, con filtro mensual, resumen recaudado y diseño legible en celular, sin dependencias nuevas.
- **Qué propuso la IA:** agregar un slice con thunk, una ruta exclusiva para cooperativas y tarjetas apiladas con estados de carga, error y vacío; probar datos, filtros, acceso por rol y viewport móvil.
- **Decisión:** Aceptado, con tarjetas apiladas y total recaudado actualizado según el mes seleccionado.
- **Por qué:** conserva la legibilidad a 360 px y permite consultar la recaudación mensual sin alterar el contrato existente.
- **Contrato:** se consume GET `/ventas`, que devuelve filas agrupadas por mes y producto con unidades e importe en ARS.
- **Cómo lo verificamos:** en `web/`, `npm test` pasó con 35 tests; `npm run lint` y `npm run build` también pasaron. No se agregaron dependencias.
