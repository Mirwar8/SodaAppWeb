# Soda App (S1 Scaffold)

Scaffold inicial del MVP para gestión de soda. Este repo sigue una arquitectura modular por dominio.

## Setup

1. Instala dependencias (cuando corresponda):
   ```bash
   npm install
   ```
2. Copia variables de entorno:
   ```bash
   cp .env.example .env.local
   ```
   Alternativa (PowerShell):
   ```powershell
   Copy-Item .env.example .env.local
   ```
3. Completa `.env.local` con valores reales.
4. Ejecuta en desarrollo:
   ```bash
   npm run dev
   ```

## Variables de entorno

Ver `.env.example`:

- `MONGODB_URI`: cadena de conexión MongoDB.
- `MONGODB_DB`: nombre de la base de datos (default `soda_management`).
- `AUTH_SECRET`: secreto para sesión/auth (placeholder en S1).

## Estructura modular

- `src/app`: rutas (App Router), layouts y API routes.
- `src/features/<dominio>`: módulos por dominio (`sales`, `purchases`, `auth`).
  - `components/`, `hooks/`, `styles/`: UI del dominio.
  - `services/`: lógica de negocio/orquestación.
  - `repositories/`: acceso a datos (MongoDB).
  - `schemas/`: validaciones/contratos.
  - `types/`: tipos del dominio.
- `src/lib`: utilidades compartidas (mongodb, auth, excel).
- `src/config`: configuración/validación de entorno.
- `src/types`: tipos globales.

## Regla de arquitectura

**UI -> handler -> service -> repository -> mongo**

- La UI no habla directo con MongoDB.
- Los handlers (route handlers / server actions) delegan en services.
- Los services aplican reglas de negocio y llaman repositories.
- Los repositories encapsulan el acceso a MongoDB.

## Estado S1

- Páginas y endpoints son placeholders mínimos.
- `src/app/api/sales/*` responde `501 Not implemented (S3)`.
- Conexión MongoDB usa cache global reusable y **no conecta al importar**.
