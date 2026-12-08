# Feria Andina · Cheatsheet de IA

## 1. Prompts y skills más usados
- `/nuevo-endpoint` — `.agents/skills/nuevo-endpoint/SKILL.md`: ruta Express por capas, contrato `docs/openapi.yaml` y tests.
- `/debug-error` — `.agents/skills/debug-error/SKILL.md`: error con stack trace; primero test que reproduzca, después fix.
- `/refactor-seguro` — `.agents/skills/refactor-seguro/SKILL.md`: refactor con tests existentes y comportamiento observable intacto.
- Prompt útil: “Implementá solo [objetivo], respetá `AGENTS.md` y OpenAPI, agregá tests y ejecutá test/lint/build”.

## 2. Comandos del proyecto
Desde `api/`:
```powershell
npm run start:dev
npm run db:reset
npm test
npm run lint
npm run build
```
Desde `web/`:
```powershell
npm run start:dev
npm test
npm run lint
npm run build
```
`db:reset` recrea el esquema local; no usar contra datos que se quieran conservar.

## 3. Reglas clave de `AGENTS.md`
- TypeScript estricto: no usar `any`; usar nombres del dominio en español.
- Toda consulta SQL parametrizada (`$1…$n`); aislar datos por cooperativa.
- Estados de pedido solo `recibido → preparado → entregado`, sin saltos.
- Diseñar mobile-first y verificar legibilidad desde 360 px.
- En PowerShell conservar UTF-8 sin BOM; para texto con acentos usar `--body-file` o Python con UTF-8.
- No leer ni modificar `.env`; no sumar dependencias sin avisar.

## 4. Errores típicos de IA y detección
- `pg` puede entregar `numeric` como `string`: convertir explícitamente a `Number` y probar `typeof`.
- PowerShell puede corromper acentos: revisar el texto publicado y usar archivo UTF-8/Python.
- Un endpoint nuevo puede omitir bordes en `docs/openapi.yaml`: contrastar parámetros, validaciones y cada código HTTP.
- Ejecutar tests y build ayuda a detectar tipos de ruta incorrectos antes del PR.

## 5. Cuándo NO conviene usar IA
- No pedir nueve tareas distintas en un único prompt; dividir por objetivo y validar cada paso.
- No permitirle tocar `.env` ni exponer credenciales.
- No mergear antes de que el pipeline de CI termine en verde.
