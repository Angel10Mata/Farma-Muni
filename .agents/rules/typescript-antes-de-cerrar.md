---
trigger: always_on
description: "El dev server no typechequea. Antes de cerrar un cambio en TypeScript hay que pasar tsc, porque Vercel falla en next build."
---

# TypeScript antes de cerrar

`pnpm dev` compila y no revisa tipos. Vercel ejecuta `next build` y ahí falla el proyecto.

Antes de dar por terminado un cambio en `*.ts` o `*.tsx`:

1. Correr `pnpm exec tsc --noEmit --pretty false`.
2. Corregir cada error que salga. No cerrar con errores de tipos aunque la pantalla se vea bien en el dev server.

No declarar un objeto como `L.PathOptions` si lleva opciones de polilínea (`smoothFactor` y similares). Esas viven en `L.PolylineOptions`. El objeto literal se valida contra el tipo de retorno, no contra lo que Leaflet acepta en runtime.
