# Plan de trabajo · Feria Andina

## Equipo y roles

| Persona (GitHub) | Rol(es) | Herramienta de IA principal |
|---|---|---|
| [@Jozzzue](https://github.com/Jozzzue) | Tech lead, back, front, QA, DevOps y bitácora | Copilot, modelo GPT 6 Luna en Standard |
| [@LeoSaracco](https://github.com/LeoSaracco) | Profesor y observador; conserva permiso `write` | — |

leo2296 dejó el equipo. Los issues quedaron asignados a @Jozzzue; el trabajo y las decisiones del proyecto quedan a cargo de una sola persona.

## Backlog

Los estados de esta tabla reflejan GitHub al 2026-12-08. Los issues #1–#12, #14 y #19 están cerrados; el trabajo del #13 está implementado en la rama `feature/13-readme-openapi` y quedará cerrado automáticamente al integrar su PR.

| # | Historia (issue) | Estimación | Responsable | Sprint | Estado |
|---|---|---|---|---|---|
| 1 | [Estructura base del repo y scripts](https://github.com/Jozzzue/ProyectoIntegradorAlkemy/issues/1) | S | [@Jozzzue](https://github.com/Jozzzue) | 1 | Cerrado |
| 2 | [RF1 · Login con dos roles (API)](https://github.com/Jozzzue/ProyectoIntegradorAlkemy/issues/2) | M | [@Jozzzue](https://github.com/Jozzzue) | 1 | Cerrado |
| 3 | [RF1 · Pantalla de login por rol (front)](https://github.com/Jozzzue/ProyectoIntegradorAlkemy/issues/3) | S | [@Jozzzue](https://github.com/Jozzzue) | 2 | Cerrado |
| 4 | [RF2 · ABM de productos con stock (API)](https://github.com/Jozzzue/ProyectoIntegradorAlkemy/issues/4) | M | [@Jozzzue](https://github.com/Jozzzue) | 1 | Cerrado |
| 5 | [RF2 · Catálogo y gestión de productos (front)](https://github.com/Jozzzue/ProyectoIntegradorAlkemy/issues/5) | M | [@Jozzzue](https://github.com/Jozzzue) | 2 | Cerrado |
| 6 | [RF3 · Crear y confirmar pedido (API)](https://github.com/Jozzzue/ProyectoIntegradorAlkemy/issues/6) | L | [@Jozzzue](https://github.com/Jozzzue) | 1 | Cerrado |
| 7 | [RF3 · Carrito y confirmación del pedido (front)](https://github.com/Jozzzue/ProyectoIntegradorAlkemy/issues/7) | M | [@Jozzzue](https://github.com/Jozzzue) | 2 | Cerrado |
| 8 | [RF4 · Cambio de estado del pedido (API)](https://github.com/Jozzzue/ProyectoIntegradorAlkemy/issues/8) | M | [@Jozzzue](https://github.com/Jozzzue) | 1 | Cerrado |
| 9 | [RF4 · Bandeja de pedidos de la cooperativa (front)](https://github.com/Jozzzue/ProyectoIntegradorAlkemy/issues/9) | M | [@Jozzzue](https://github.com/Jozzzue) | 2 | Cerrado |
| 10 | [RF5 · Ventas por producto y por mes (API)](https://github.com/Jozzzue/ProyectoIntegradorAlkemy/issues/10) | M | [@Jozzzue](https://github.com/Jozzzue) | 1 | Cerrado |
| 11 | [RF5 · Panel de ventas (front)](https://github.com/Jozzzue/ProyectoIntegradorAlkemy/issues/11) | M | [@Jozzzue](https://github.com/Jozzzue) | 2 | Cerrado |
| 12 | [Pipeline de CI en GitHub Actions](https://github.com/Jozzzue/ProyectoIntegradorAlkemy/issues/12) | M | [@Jozzzue](https://github.com/Jozzzue) | 1 | Cerrado |
| 13 | [README verificado y OpenAPI actualizado](https://github.com/Jozzzue/ProyectoIntegradorAlkemy/issues/13) | M | [@Jozzzue](https://github.com/Jozzzue) | 2 | Implementado; PR pendiente de merge |
| 14 | [Bitácora, impacto de la IA y cheatsheet](https://github.com/Jozzzue/ProyectoIntegradorAlkemy/issues/14) | S | [@Jozzzue](https://github.com/Jozzzue) | 1 y 2 | Cerrado |
| 19 | [Base de datos local y de pruebas](https://github.com/Jozzzue/ProyectoIntegradorAlkemy/issues/19) | — | [@Jozzzue](https://github.com/Jozzzue) | Antes del Sprint 1 | Cerrado |

El backlog de los issues #1 a #14 y #19 está implementado. El #13 se cerrará automáticamente cuando se integre el PR; mientras tanto, la rama y el CI deben permanecer al día.

El PR #24 actualizó la documentación del equipo. El PR #33 completó y cerró el issue #14, incluidos `docs/impacto.md`, las skills de `.agents/skills/` y `docs/cheatsheet.md`. `—` indica que la estimación no está registrada.

## Sprints

- **Sprint 1:** completado; API, base de datos (#19) y CI (#12) cerrados.
- **Sprint 2:** completado; web (#3, #5, #7, #9 y #11) e issue #14 cerrados. El issue #13 está implementado y pendiente de integración del PR.

## Acuerdos de trabajo

- Ramas: `feature/<issue>-<nombre>`. Todo PR apunta a `master` y enlaza su issue. Usar `Closes #N` solo cuando el PR cumpla todos los criterios; para una entrega parcial, usar `Refs #N`.
- Antes de pedir el merge, Jozzzue completa una autorrevisión con checklist y una revisión asistida por IA, registrada en un comentario del PR. Cada observación de la IA recibe un veredicto: 🟢 correcto, 🟡 discutible o 🔴 incorrecto. Jozzzue evalúa las observaciones y realiza el merge.
- No hay revisión humana independiente. La revisión asistida por IA no equivale a una aprobación humana; se compensa con autorrevisión, CI obligatorio y registro explícito de observaciones y decisiones.
- No mergear con CI en rojo. Tras el commit inicial de planificación, no hacer push directo a `master`.
- La protección de `master` requiere PR, cero aprobaciones, checks `api` y `web` exitosos con la rama al día y conversaciones resueltas; también se aplica a administradores. Se mantiene la prohibición de force-push y borrado.
- El contrato entre front y back es `docs/openapi.yaml`: cualquier actualización se hace en un PR.
- Las decisiones de dominio (qué cuenta como venta y cuándo se descuenta stock) se registran en la bitácora.
- Seguimiento: revisión diaria del tablero en lugar de reunión de equipo.

## Riesgos y cómo los manejamos

| Riesgo | Qué hacemos si pasa |
|---|---|
| Equipo de una persona: capacidad limitada y dependencia de una sola persona | Revisar prioridades del tablero a diario, mantener primero el back (#6, #8 y #10), dividir entregas y avisar/replanificar si el alcance no entra en la fecha. |
| Sin revisión humana independiente | Hacer autorrevisión con checklist, mantener CI obligatorio y pedir revisión asistida por IA con veredicto por observación; Jozzzue decide y registra qué corregir. La IA no sustituye una aprobación humana. |
| CI del PR #13 falla o detecta diferencias con master | Corregir el fallo en la rama y volver a verificar ambas aplicaciones antes de integrar. |
| Front y back no encajan (nombres de campos, códigos HTTP) | Usar OpenAPI como contrato y corregir cualquier desajuste en un PR. |
| Ramas largas que no integran | Mantener historias pequeñas y revisar el tablero a diario. |
| La IA propone código sin tests o fuera del pedido | Contrastar cada cambio con el issue, ejecutar CI y descartar lo que no esté en el alcance. |
| Nos quedamos sin cuota de la herramienta de IA | Guardar el trabajo en la rama y continuar sin IA si hace falta; no cambiar de modelo sin revisar estas instrucciones. |
| Se sube un secreto al repo | Revocar y rotar la credencial; mantener `.env` en `.gitignore` y `.env.example` sin valores. |
