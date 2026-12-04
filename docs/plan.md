# Plan de trabajo · Feria Andina

## Equipo y roles
| Persona | Rol(es) | Herramienta de IA principal |
|---|---|---|
| Persona A (@usuario-a) | Tech lead, Back, DevOps | … |
| Persona B (@usuario-b) | Front, QA, Bitácora | … |

Con dos personas, cada una revisa los PRs de la otra. La bitácora la escriben las dos.

## Backlog priorizado
Los números son los de los issues del repo (se crean en este orden).

| # | Historia (link al issue) | Estimación | Responsable | Sprint |
|---|---|---|---|---|
| 1 | Estructura base del repo y scripts | S | A | 1 |
| 2 | RF1 · Login con dos roles (API) | M | A | 1 |
| 3 | RF1 · Pantalla de login por rol (front) | S | B | 1 |
| 4 | RF2 · ABM de productos con stock (API) | M | A | 1 |
| 5 | RF2 · Catálogo y gestión de productos (front) | M | B | 1 |
| 6 | RF3 · Crear y confirmar pedido (API) | L | A | 1 |
| 7 | RF3 · Carrito y confirmación del pedido (front) | M | B | 2 |
| 8 | RF4 · Cambio de estado del pedido (API) | M | A | 2 |
| 9 | RF4 · Bandeja de pedidos de la cooperativa (front) | M | B | 2 |
| 10 | RF5 · Ventas por producto y por mes (API) | M | A | 2 |
| 11 | RF5 · Panel de ventas (front) | M | B | 2 |
| 12 | Pipeline de CI en GitHub Actions | M | A | 1 |
| 13 | README verificado y OpenAPI actualizado | M | A + B | 2 |
| 14 | Bitácora, impacto de la IA y cheatsheet | S | A + B | 1 y 2 |

Prioridad alta: todo menos RF5 (10 y 11) y la bitácora (14), que son prioridad media. Si falta tiempo, RF5 es lo primero que se recorta y se anota en «Próximos pasos» del README.

## Sprints
- Sprint 1 (del … al …): base del repo, CI, login, productos y pedidos de punta a punta (issues 1 a 6 y 12).
- Sprint 2 (del … al …): carrito, estados, panel de ventas, README verificado y bitácora al día (issues 7 a 11, 13 y 14).

## Acuerdos del equipo
- Ramas: feature/<issue>-<nombre>
- Commits en formato Conventional Commits, en español.
- Todo PR tiene al menos una revisión de la otra persona y enlaza su issue (Closes #N).
- Nadie mergea con el pipeline en rojo.
- El contrato entre front y back es docs/openapi.yaml: si alguien lo cambia, lo hace en un PR que revisan las dos personas.
- Qué cuenta como venta, y cuándo se descuenta el stock: decisiones del equipo, registradas en la bitácora.
- Reunión de seguimiento: …

## Riesgos y cómo los manejamos
| Riesgo | Qué hacemos si pasa |
|---|---|
| Poco tiempo para terminar todo | Recortamos RF5 y lo dejamos en «Próximos pasos»; priorizamos el recorrido completo publicar, pedir, cambiar estado |
| Front y back no encajan (nombres de campos, códigos HTTP) | El OpenAPI manda; se corrige en un PR revisado por las dos personas |
| Ramas largas que no integran | Historias chicas y merge a main todos los días |
| La IA propone código sin tests o que no pedimos | Todo pasa por diseño, código, tests y review; descartamos lo que no esté en el brief |
| Nos quedamos sin cuota de la herramienta de IA | Commit antes de cambiar; seguimos con otro modelo leyendo AGENTS.md |
| Se sube un secreto al repo | Revocar y rotar la credencial; .env en .gitignore y .env.example sin valores |