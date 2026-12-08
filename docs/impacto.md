# Impacto de la IA en Feria Andina

Estimaciones sin IA: referencia retrospectiva para una persona desarrolladora junior. El repositorio no registra cronómetro por tarea; las tareas recientes se estiman en ≈20 min según la actividad de commits/PRs (rango orientativo de 15–25 min, sin contar esperas de CI). Los errores y ajustes se limitan a los registrados en la bitácora y en los PRs.

| Tarea | Estimado sin IA | Real con IA | Errores encontrados | Retrabajo | ¿Valió la pena? |
|---|---:|---:|---|---|---|
| Planificación y tablero (`gh` CLI + backlog) | 3 h | 1,5 h | 2: prompt inicial de 9 pasos se colgó; PowerShell corrompió acentos en 14 issues | 2 intentos + script Python de limpieza | Dudoso en el 1.er intento; sí al acotar |
| PostgreSQL y CI (`#19`, `#12`) | 4 h | 1 h | 2: `www.npmjs.com` respondió 403; PUT de branch protection respondió 422 al combinar `contexts` y `checks` | 1 corrección | Sí |
| Login API con roles, scrypt y JWT (`#2`) | 4 h | 35 min | 0 registrados | 0 | Sí |
| ABM de productos con stock (`#4`) | 4 h | 30 min | 2: OpenAPI omitía 400 para `id` inválido en DELETE; el primer build falló por tipado de parámetros de ruta | 1 corrección | Sí |
| Crear y confirmar pedido con transacción (`#6`) | 5 h | 20 min | 0 registrados | 0 | Sí |
| Cambio de estado y bandeja API (`#8`) | 3,5 h | 20 min | 1: primer `npm run build` falló por tipado TypeScript | 1 corrección | Sí |
| Ventas por producto y mes API (`#10`) | 3 h | ≈20 min | 0 registrados | 0 | Sí |
| Login mobile-first (`#3`) | 2,5 h | ≈20 min | 0 registrados | 0 | Sí |
| Catálogo y gestión de productos mobile-first (`#5`) | 4 h | ≈20 min | 0 registrados | 0 | Sí |
| Carrito y confirmación de pedido mobile-first (`#7`) | 3,5 h | ≈20 min | 0 registrados | 0 | Sí |
| Bandeja de pedidos mobile-first (`#9`) | 3,5 h | ≈20 min | 0 registrados | 0 | Sí |
| Panel de ventas mobile-first (`#11`) | 2,5 h | ≈20 min | 0 registrados | 0 | Sí |

La IA aceleró más el scaffolding, las pruebas de integración y las pantallas mobile-first cuando cada pedido tuvo un alcance acotado.
La ayuda fue útil en tareas concretas, pero los tiempos de las últimas filas son aproximaciones retrospectivas, no mediciones de reloj.
Generó fricción un prompt con nueve objetivos y comandos de PowerShell con caracteres especiales; acotar el prompt y usar archivos UTF-8 evitó repetir esos problemas.
