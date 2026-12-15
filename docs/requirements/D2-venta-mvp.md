# D2 — Factura de VENTA (MVP) — borrador confirmado

## Campos (v1, solo totales)
| Campo | Requerido | Tipo | Nota |
|---|---:|---|---|
| fecha | Sí | date (DD/MM/AAAA, ISO interno) | Obligatoria |
| hora | No | HH:mm | Opcional. Si falta: `timeReported=false` |
| numero_factura | Sí (auto) | string | `N-YYYYMMDD` (1-YYYYMMDD = primera del día) |
| tipo | Sí | enum | `venta` (compra va a `purchases`) |
| total_crc | Sí | decimal (CRC) | Obligatorio |
| metodo_pago | Preferible | enum | efectivo/sinpe/tarjeta/otro |
| estado | Sí | enum | valida/anulada/devuelta |
| vendedor | Sí | ref usuario | quien registró |
| nota | No | string | opcional |
| categoria_venta | No (v1) | - | NO por ahora. Se agregará cuando el menú esté estructurado en la app (menú = base de venta). |

## Reglas
- Sin líneas de producto/ingrediente en v1 (D3).
- Hora no aparece en factura física: se puede capturar opcional; si no existe, no se inventa y se excluye de KPI por hora.
- Compras: misma idea pero colección/módulo separado (`purchases`), post-MVP.

## KPIs que esto habilita
- Ventas por fecha/día/semana/mes/año (sí).
- Productos/categorías más vendidas por día de semana (sí, si se guarda `categoria_venta`).
- Horas pico (solo registros con `timeReported=true`).