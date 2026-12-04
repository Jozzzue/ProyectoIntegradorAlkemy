# Feria Andina

Base del proyecto con una API Express y una aplicación web React.

## Requisitos

- Node.js 24 o superior
- npm

## API

```powershell
cd api
npm ci
npm run start:dev
```

La comprobación de salud queda disponible en `http://localhost:3000/health`.

## Web

```powershell
cd web
npm ci
npm run start:dev
```

Vite muestra la URL local al iniciar.

## Verificación

Desde `api/` o `web/`, según la aplicación:

```powershell
npm test
npm run lint
npm run build
```

La configuración local se documentará en `.env.example`; no guardar secretos ni versionar archivos `.env`.
