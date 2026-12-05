# Plan de trabajo · Feria Andina

## Equipo y roles
| Persona (GitHub) | Rol(es) | Herramienta de IA principal |
|---|---|---|
| Jozzzue | Tech lead, Back, DevOps | Copilot (planificación) |
| leo2296 | Front, QA, Bitácora | No confirmado |
| LeoSaracco | Profesor (seguimiento) | — |

El repositorio es público y `LeoSaracco` conserva permiso `write` por decisión confirmada del equipo. Aunque el código es legible públicamente, su colaboración mantiene capacidad de escritura; no es un acceso de solo lectura.

Con dos personas, cada una revisa los PRs de la otra. El QA (`leo2296`) escribe los tests de integración y prueba el recorrido completo. La bitácora la escriben las dos.

## Backlog priorizado
Los números corresponden a los issues del repositorio. Al crear el backlog, los 14 issues quedaron en el proyecto Feria Andina, en estado Por hacer.

| # | Historia (link al issue) | Estimación | Responsable | Sprint |
|---|---|---|---|---|
| 1 | [Estructura base del repo y scripts](https://github.com/Jozzzue/ProyectoIntegradorAlkemy/issues/1) | S | Jozzzue | 1 |
| 2 | [RF1 · Login con dos roles (API)](https://github.com/Jozzzue/ProyectoIntegradorAlkemy/issues/2) | M | Jozzzue | 1 |
| 3 | [RF1 · Pantalla de login por rol (front)](https://github.com/Jozzzue/ProyectoIntegradorAlkemy/issues/3) | S | leo2296 | 1 |
| 4 | [RF2 · ABM de productos con stock (API)](https://github.com/Jozzzue/ProyectoIntegradorAlkemy/issues/4) | M | Jozzzue | 1 |
| 5 | [RF2 · Catálogo y gestión de productos (front)](https://github.com/Jozzzue/ProyectoIntegradorAlkemy/issues/5) | M | leo2296 | 1 |
| 6 | [RF3 · Crear y confirmar pedido (API)](https://github.com/Jozzzue/ProyectoIntegradorAlkemy/issues/6) | L | Jozzzue | 1 |
| 7 | [RF3 · Carrito y confirmación del pedido (front)](https://github.com/Jozzzue/ProyectoIntegradorAlkemy/issues/7) | M | leo2296 | 2 |
| 8 | [RF4 · Cambio de estado del pedido (API)](https://github.com/Jozzzue/ProyectoIntegradorAlkemy/issues/8) | M | Jozzzue | 2 |
| 9 | [RF4 · Bandeja de pedidos de la cooperativa (front)](https://github.com/Jozzzue/ProyectoIntegradorAlkemy/issues/9) | M | leo2296 | 2 |
| 10 | [RF5 · Ventas por producto y por mes (API)](https://github.com/Jozzzue/ProyectoIntegradorAlkemy/issues/10) | M | Jozzzue | 2 |
| 11 | [RF5 · Panel de ventas (front)](https://github.com/Jozzzue/ProyectoIntegradorAlkemy/issues/11) | M | leo2296 | 2 |
| 12 | [Pipeline de CI en GitHub Actions](https://github.com/Jozzzue/ProyectoIntegradorAlkemy/issues/12) | M | Jozzzue | 1 |
| 13 | [README verificado y OpenAPI actualizado](https://github.com/Jozzzue/ProyectoIntegradorAlkemy/issues/13) | M | Jozzzue | 2 |
| 14 | [Bitácora, impacto de la IA y cheatsheet](https://github.com/Jozzzue/ProyectoIntegradorAlkemy/issues/14) | S | Jozzzue y leo2296 | 1 y 2 |

Prioridad alta: todo menos RF5 (10 y 11) y la bitácora (14), que son prioridad media. Si falta tiempo, RF5 es lo primero que se recorta y se anota en «Próximos pasos» del README.

## Sprints
- Sprint 1 (del ⚠️ COMPLETAR al ⚠️ COMPLETAR): base del repo, CI, login, productos y pedidos de punta a punta (issues 1 a 6 y 12).
- Sprint 2 (del ⚠️ COMPLETAR al ⚠️ COMPLETAR): carrito, estados, panel de ventas, README verificado y bitácora al día (issues 7 a 11, 13 y 14).

## Acuerdos del equipo
- Ramas: feature/<issue>-<nombre>
- Commits en formato Conventional Commits, en español.
- Todo PR apunta a master, enlaza su issue y espera revisión de la otra persona. Usar Closes #N solo cuando el PR cumpla todos los criterios; para una entrega parcial, usar Refs #N.
- Nadie mergea con el pipeline en rojo.
- Tras el commit inicial de planificación, no se hace push directo a master.
- master requiere PR, una aprobación (también para administradores), checks api y web exitosos con la rama al día; no permite force-push ni borrado.
- El contrato entre front y back es docs/openapi.yaml: si alguien lo cambia, lo hace en un PR que revisan las dos personas.
- Qué cuenta como venta, y cuándo se descuenta el stock: decisiones del equipo, registradas en la bitácora.
- Reunión de seguimiento: ⚠️ COMPLETAR

## Riesgos y cómo los manejamos
| Riesgo | Qué hacemos si pasa |
|---|---|
| Poco tiempo para terminar todo | Recortamos RF5 y lo dejamos en «Próximos pasos»; priorizamos el recorrido completo publicar, pedir, cambiar estado |
| Front y back no encajan (nombres de campos, códigos HTTP) | El OpenAPI manda; se corrige en un PR revisado por las dos personas |
| Ramas largas que no integran | Historias chicas y merge a main todos los días |
| La IA propone código sin tests o que no pedimos | Todo pasa por diseño, código, tests y review; descartamos lo que no esté en el brief |
| Nos quedamos sin cuota de la herramienta de IA | Commit antes de cambiar; seguimos con otro modelo leyendo AGENTS.md |
| Se sube un secreto al repo | Revocar y rotar la credencial; .env en .gitignore y .env.example sin valores |