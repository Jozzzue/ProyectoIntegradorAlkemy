# Feria Andina · instrucciones para agentes de IA

## Stack
- Front: React + TypeScript + Redux Toolkit (carpeta /web)
- Back: Node + Express + PostgreSQL (carpeta /api)

## Comandos
- Instalar dependencias: npm install
- Correr tests: npm test
- Revisar estilo: npm run lint

## Convenciones
- TypeScript estricto: no usar `any`.
- Nombres del dominio en español: producto, pedido, cooperativa.
- Commits con Conventional Commits (feat:, fix:, docs:, test:).
- En PowerShell, generar texto con acentos en UTF-8 sin BOM; para GitHub, preferir `--body-file` o Python con UTF-8.

## Revisión y merge de PRs
- Todo PR apunta a `master` y enlaza su issue. Usar `Closes #N` solo cuando el PR cumpla todos sus criterios; para una entrega parcial, usar `Refs #N`.
- Antes del merge, comprobar CI en verde, completar la autorrevisión con checklist y registrar la revisión asistida por IA en un comentario del PR. Clasificar cada observación como 🟢 correcto, 🟡 discutible o 🔴 incorrecto; el autor evalúa las observaciones y realiza el merge.
- No hay revisión humana independiente: la revisión asistida por IA no equivale a una aprobación humana.

## Datos y estados del dominio
- Todas las consultas SQL deben ser parametrizadas.
- Cada cooperativa solo puede acceder a sus propios datos.
- Los pedidos avanzan de recibido a preparado y de preparado a entregado; no se permiten saltos.

## No hacer
- No agregar dependencias nuevas sin avisar.
- No leer ni modificar archivos .env.
- No cambiar la estructura fuera de los issues aprobados; el issue #1 autoriza la estructura base api/ y web/.