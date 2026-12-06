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
- **Cómo lo verificamos:** la API pasó `npm test` con 104 tests, lint y build; en la prueba de romper, quitar `AND cooperativa_id` hizo que PATCH devolviera 200 para un producto ajeno y el test correspondiente falló; también se realizó una prueba manual con Postman. Falta la revisión de leo2296.
