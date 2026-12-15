# Soda App (S3 - Auth mínima + RBAC)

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
- `AUTH_SECRET`: secreto para firmar la cookie de sesión (HMAC SHA-256). **Obligatorio en producción** y no puede ser `dev-change-me`.
- `AUTH_ADMIN_USER` / `AUTH_ADMIN_PASS`: credenciales del admin.
- `AUTH_SELLER_USER` / `AUTH_SELLER_PASS`: credenciales del vendedor.
- `AUTH_ECONOMIST_USER` / `AUTH_ECONOMIST_PASS`: credenciales del economista.

### Credenciales (MVP por entorno)

- **Producción**: define `AUTH_SECRET` real y **todas** las contraseñas (`AUTH_ADMIN_PASS`, `AUTH_SELLER_PASS`, `AUTH_ECONOMIST_PASS`). Si falta alguna, la app falla con error claro (no usa defaults).
- **Desarrollo**: para facilitar el scaffold local, si faltan credenciales la app puede usar defaults locales **no aptos para producción**. Define tus propias credenciales en `.env.local`.

> Seguridad: no publiques contraseñas reales en el repo ni en la documentación. Usa placeholders y variables de entorno/secret manager.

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

## Estado S3 (auth mínima funcional)

- Sesión real en cookie `httpOnly` `soda_session`, firmada con `AUTH_SECRET` (HMAC SHA-256, payload JSON base64url `{sub,name,role,iat,exp}`).
- `src/lib/auth/session.ts`: `getSession()`, `createSessionToken()`, `verifySessionToken()`, helpers de cookie y autenticación por credenciales de entorno.
- Login real en `/login` (form usuario/contraseña, POST a `/api/auth/login`, redirect a `/admin/ventas`).
- Logout desde el layout admin (`POST /api/auth/logout`).
- Guards RBAC server-side mantienen 401/403 en API.
- `/admin` requiere sesión en server-side (redirect a `/login` si no hay sesión).

### Roles (D4)

- **Admin**: todo (incluye compras, corregir/anular/devolución).
- **Vendedor**: crea ventas (MVP) y compras después; **NO** edita/anula.
- **Economista**: solo lectura global (semana/mes/año), puede ver reportes/export autorizado; no crear/editar/anular.

## Endpoints

### Auth
- `POST /api/auth/login` -> valida credenciales, setea cookie, retorna usuario.
- `POST /api/auth/logout` -> limpia cookie.
- `GET /api/auth/me` -> retorna sesión actual o `401`.

### Sales / Reports (protegidos por RBAC)
- `GET /api/sales` -> `sales:read`
- `POST /api/sales` -> `sales:create`
- `GET /api/sales/:id` -> `sales:read`
- `PATCH /api/sales/:id` -> `sales:update`
- `DELETE /api/sales/:id` -> `sales:void`
- `GET /api/reports/basic` -> `reports:read`
- `GET /api/reports/export` -> `sales:export`
