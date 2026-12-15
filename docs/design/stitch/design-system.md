# SodaOps — Sistema de diseño (resumen para implementación)

Fuente: Stitch export (2026-03-13) + decisiones D1-D5.

## Tokens base
- Primary: #00450D (dark: #91D78A)
- Secondary: #9B4500 (alertas/pagos próximos)
- Success #15803D / Warning #B45309 / Error #BA1A1A / Info #0369A1
- Surface light: #F7FBF1, container #FFFFFF/#F2F5EC, outline #C0C9BB
- Radius: 6/8/12/16/9999. Spacing: escala 4/8px.
- Fonts: Wix Madefor Display (headlines), Radio Canada Big (UI/body), Red Hat Mono (montos/fechas/códigos).
- Formato: CRC `₡` (tabular-nums), fecha DD/MM/AAAA, zona America/Costa_Rica.

## Reglas UX
- Estados: loading skeleton, vacío, éxito, error conexión, error validación, acceso denegado, confirmación sensible.
- Confirmar antes de anular/devolver.
- Acciones con verbo: "Guardar venta", "Anular factura", "Exportar reporte".

## Alineación con D1-D5
- D1: tipo Venta/Compra. Prioridad Ventas. Compras separadas (`purchases`).
- D3: MVP ventas = solo totales (sin líneas de producto/ingrediente).
- D4: Admin todo; Vendedor crea ventas (MVP) y compras después; Economista solo lectura global.
- D5: App muestra KPIs básicos; márgenes/COGS reales en Power BI.

## Pantallas faltantes (pedir a Stitch)
1. Login
2. Ventas (lista + filtros + detalle)
3. Registrar venta (form v1 solo totales)
4. Reportes básicos (sem/mes/año)
5. Compras (post-MVP)
6. Gastos / Servicios
7. Menú público (mobile) + Menú admin
8. Usuarios/config (admin)