# Soda App (S2 - RBAC base)

Scaffold MVP para gestión de soda. Arquitectura modular por dominio.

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
- `AUTH_SECRET`: secreto para sesión/auth (placeholder; auth real pendiente en S3+).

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

## Estado S2 (base Auth/RBAC, sin auth real)

- Se agregó base RBAC server-side en `src/lib/auth/` (tipos, permisos, guardas, errores tipados).
- `getSession()` es placeholder explícito y retorna `null` (no hay login real aún). No se simula sesión por headers/cookies.
- Los route handlers de `sales` aplican el patrón `requirePermission(...)`:
  - sin sesión => `401`
  - sin permiso => `403`
  - autorizado => `501 Not implemented (S3)` (lógica pendiente)
- Tipos de `sales` alineados al modelo D2 (campos/auditoría). Sin implementación de lógica.

### Roles (D4)

- **Admin**: todo (incluye compras, corregir/anular/devolución).
- **Vendedor**: crea ventas (MVP) y compras después; **NO** edita/anula.
- **Economista**: solo lectura global (semana/mes/año), puede ver reportes/export autorizado; no crear/editar/anular.

## Endpoints (estado actual)

- `GET /api/sales` -> requiere `sales:read` (401/403/501)
- `POST /api/sales` -> requiere `sales:create` (401/403/501)
- `GET /api/sales/:id` -> requiere `sales:read` (401/403/501)
- `PATCH /api/sales/:id` -> requiere `sales:update` (401/403/501)
- `DELETE /api/sales/:id` -> requiere `sales:void` (401/403/501)
