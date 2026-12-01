---
trigger: always_on
description: "Diseño UX/UI zinc — tema, botones, modales, toastify, SweetAlert, gráficos, animaciones, offline"
---

# Diseño UX/UI

## Tema

- Claro: página blanca; cards `zinc-50`; header/layout `zinc-100`.
- Oscuro: página `zinc-900`; cards/componentes `zinc-800`.

## Scroll

- Sin barras de scroll visibles en toda la app (no ocupan ancho ni alto).
- El desplazamiento sigue con rueda, trackpad y gestos táctiles.
- Reset global obligatorio en `src/app/globals.css` (`@layer base`: `scrollbar-width: none`, `-ms-overflow-style: none`, `*::-webkit-scrollbar { display: none }`).
- Prohibido reintroducir barras por componente (`::-webkit-scrollbar` visibles, thumbs, `custom-scrollbar` decorativo, etc.).

## Prohibiciones globales

- Botones de acción: **solo** `SigetActionButton` (`@/components/ui/siget-action-button`) — RippleButton + MorphHoverIcon, una palabra, icono a la derecha, contenido centrado, **sin sombra**. Ver skill `ui-tema-botones`. Sin excepciones (pantallas, modales, listas).
- Formularios flotantes: solo `ModalShell`. Prohibido `Dialog` de shadcn.
- Feedback: solo `react-toastify`; un `ToastContainer` global.
- SweetAlert solo **fuera** de `ModalShell`; dentro → `ModalConfirmDelete`.
- Listas dinámicas: `AnimatePresence` + `motion` con `layout`.
- Conexión: un solo `OfflineBanner` global; respetar `--banner-height`.
- Menús flotantes (`DropdownMenu`, popovers, menús de 3 puntos): **fondo opaco sólido**. Prohibido dejar solo `bg-popover` si se ve transparente. Usar `bg-white dark:bg-zinc-900`, `opacity-100` y `z` alto (p. ej. `z-[200]`) para que no se transparente contenido detrás (paginación, filas, etc.).
- Fechas en pantalla (tablas, filas, cards, timelines): `formatFechaHora24Gt` → `Lun 01/02/26, 17:00`. Ver `.agents/rules/estructura-de-proyecto.md`.

## Modales (`ModalShell` y panel perfil)

- Formulario: `ModalForm` + `ModalField` + `ModalLabel` + `ModalInput` / `ModalTextarea` / `ModalFechaInput` (import desde `general-modal.tsx`).
- Superficies: header y contenido `white` / `dark:zinc-900`; cuerpo scroll con `px-4 pt-3 sm:px-5`; footer `zinc-100` / `dark:zinc-800` + `border-t border-zinc-200/80` / `dark:border-zinc-700`.
- Overlay escritorio: `md:bg-black/40 md:backdrop-blur-xl md:dark:bg-black/55`; móvil fondo sólido `zinc-100` / `dark:zinc-900`.
- Panel: `md:max-w-lg md:rounded-3xl`, borde `border-border/60`, `max-h-[min(42rem,calc(100dvh-2rem))]` cuando el flujo es alto; móvil `h-dvh` sin bordes redondeados.
- Título header: `modalAccentClass`, `text-sm` truncado (ej. `Acceso · {nombre}`); **cerrar** con `SigetActionButton` `iconOnly` cuadrado (`shrink-0`, sin `w-auto` en iconOnly).
- Footer acciones mixtas: **izquierda** control de estado (toggle, texto); **derecha** `SigetActionButton` Guardar (`w-auto shrink-0`); `justify-between`; `pb-[max(0.5rem,env(safe-area-inset-bottom))]`; `md:rounded-b-3xl`.
- Footer formulario simple: `ModalFooter` centrado con `ModalCancelButton` + `ModalSubmit`.
- Skill `ui-modales` (patrón `VerPerfil` + `ModalShell`).

## Skills UI (cargar según necesidad)

| Skill | Cuándo |
|-------|--------|
| `ui-tema-botones` | **Obligatorio** en todo botón de acción — RippleButton + morphicon |
| `ui-modales` | ModalShell, formularios flotantes |
| `ui-toastify` | toast.success/error/warn |
| `ui-sweetalert` | Confirmaciones fuera de modal |
| `ui-graficos` | Donas, barras, anillos de progreso, KPIs |
| `ui-animaciones-listas` | Filas/tarjetas que se agregan o quitan |
| `ui-offline-banner` | Layouts sticky, estado offline/lento |
| `ui-visor-pdf` | PDF/imagen pública: `/archivos/[token]`, proxy `/raw`, `ManualPdfMobileViewer` (sin iframe ni Storage) |

Los skills del proyecto viven en `.agents/skills/`.
