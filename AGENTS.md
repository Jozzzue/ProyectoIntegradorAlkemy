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

## Datos y estados del dominio
- Todas las consultas SQL deben ser parametrizadas.
- Cada cooperativa solo puede acceder a sus propios datos.
- Los pedidos avanzan de recibido a preparado y de preparado a entregado; no se permiten saltos.

## No hacer
- No agregar dependencias nuevas sin avisar.
- No leer ni modificar archivos .env.
- No cambiar la estructura fuera de los issues aprobados; el issue #1 autoriza la estructura base api/ y web/.