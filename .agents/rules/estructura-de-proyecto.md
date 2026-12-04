---
trigger: always_on
description: "Stack, estructura de carpetas, código y enrutamiento"
---

# Estructura de proyecto

## Stack

- Next.js (App Router), TypeScript estricto, Supabase (Auth, RLS, Storage), Tailwind CSS, TanStack Query, Zod, todo se instala con pnpm.

## Estructura de componentes

Todo componente es autocontenido en `components/[nombre-componente]/`:

- `NombreRepresentativo.tsx` — entrada y render (nombre según función, no genérico)
- `forms/Crear.tsx` — inserción
- `forms/VerEditar.tsx` — edición
- `lib/hooks.ts` — hooks y TanStack Query
- `lib/actions.ts` — Server Actions
- `lib/zod.ts` — schemas y tipos (`z.infer`, sin `types.ts` ni `interfaces.ts`)
- `lib/helpers.ts` — opcional: funciones puras de dominio (formato, normalización, filtros)

Prohibido dispersar lógica del módulo fuera de esa carpeta.

## Código

- Sin comentarios explicativos en archivos de código.
- Sin `any`; `strictNullChecks` obligatorio.
- Mutaciones: Server Actions en `lib/actions.ts`.
- Cliente async: TanStack Query (`useQuery` / `useMutation`), no `useEffect` para carga de datos.
- Antes de crear features, inspeccionar la carpeta del componente y respetar su estructura existente.

## Server Actions (seguridad)

- Validar sesión Supabase antes de mutar o leer datos privados.
- Validar input con `.safeParse()` de `lib/zod.ts`; nunca pasar formularios directo a Supabase.
- `try/catch`; devolver códigos/mensajes controlados, no errores internos de DB/OS.

## Enrutamiento (`app/`)

- `page.tsx` solo importa el componente principal dentro de `<Suspense>`.
- Prohibido UI compleja, lógica de negocio o estado en `page.tsx`.

## Modales

Implementación única en `components/ui/general-modal.tsx` (`ModalShell`, `ModalForm`, `ModalField`, `ModalLabel`, `ModalInput`, `ModalTextarea`, `ModalFechaInput`, `ModalCancelButton`, `ModalSubmit`, `ModalFooter`, `ModalConfirmDelete`, `modalFieldClass`, `modalAccentClass`).

Formato: header/contenido mismo fondo (`white` / `zinc-900`); footer diferenciado; título y labels azul Trifinio (`#2c5f9b` / `#6f9fd4`); `ModalField` `space-y-2.5`; fechas con `ModalFechaInput`. Detalle en skill `ui-modales` y `.agents/rules/diseno-ux-ui.md`.

## Botones de acción

Obligatorio `SigetActionButton` en toda la app (skill `ui-tema-botones`). Prohibido botones ad hoc, `Button` de shadcn o `ModalSubmit` legacy para acciones.

## Al crear un componente nuevo

Usar el skill `nuevo-componente` (`.agents/skills/nuevo-componente/`), que contiene el procedimiento paso a paso y las plantillas de cada archivo.

Si el módulo necesita aparecer en el menú lateral, usar también `menu-lateral`.

## Fechas

- Instantes con hora: `timestamptz`. Solo día: `date`.
- Visualización (tablas, cards, historiales, “última actualización”, listados): **siempre** `Lun 01/02/26, 17:00` — día corto capitalizado, `DD/MM/YY`, coma, hora **24 h**. Zona `America/Guatemala`. Función `formatFechaHora24Gt` en `@/lib/fechas-gt.ts`.
- Prohibido `toLocaleString` ad hoc, AM/PM, mes en letras o ISO crudo en UI.
- Captura en formularios: `ModalFechaInput` (`DD/MM/AAAA`) cuando el campo es solo día.
