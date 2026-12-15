# Stitch — pantallas entregadas (2026-03-13)

Fuente: usuario pegó HTML + texto de Stitch en chat.

## Pantallas
1. Login — SodaOps (normal / error credenciales / acceso denegado)
2. Ventas — Lista — SodaOps (filtros, estados válida/anulada/devuelta, paginación, estados UI datos/cargando/vacío/error red)
3. Registrar Venta (MVP) — SodaOps (solo totales; campos marcados "por confirmar"; validación y éxito)
4. Detalle de Venta — SodaOps (solo lectura; admin corrige/anula/devolución con modal confirmación)
5. Reportes Básicos — SodaOps (semana/mes/año/rango; totales CRC; aviso Power BI)
6. Menú Público — La Esquinita (mobile independiente; no expuesto aquí en HTML completo en este guardado)

## Nota importante
- Stitch generó HTML con Tailwind CDN + CSS inline/JS inline (prototipo).
- Para implementación real: convertir a Next.js + Tailwind + componentes React por módulo + CSS/estilos separados cuando aplique. Nada de mega-archivos.
- Falta modo nocturno verificado en todas las nuevas pantallas y versión móvil específica de "Registrar venta".

## Regla de organización (prioridad)
- 1 responsabilidad por archivo.
- `features/<modulo>/{components,services,repositories,schemas,types,hooks,styles}`.
- UI no toca DB. Handlers pequeños. Mongo client único.