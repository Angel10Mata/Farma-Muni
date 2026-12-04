---
trigger: always_on
description: "Prohibir cambios en Supabase remoto sin confirmación explícita del usuario"
---

# Supabase — no ejecutar sin permiso

Nunca usar en el proyecto remoto de Supabase (MCP `apply_migration`, `execute_sql` con escritura, ni borrados) **sin que el usuario lo autorice en el mismo chat** con un mensaje explícito (por ejemplo: "sí, aplícalo en Supabase").

## Antes de proponer ejecutar algo en la base

Comunicar en el chat, en lenguaje claro:

- Qué operación es (migración, consulta, rollback).
- Tablas o funciones afectadas.
- Si hay `DROP`, `DELETE`, `ALTER` que quite columnas o `TRUNCATE`.
- Si los datos afectados son solo módulo nuevo (`res_tri_*`) o tablas del sistema (`profiles`, `act_*`, `ot_*`, etc.).

Esperar confirmación. Si no hay confirmación, limitarse a:

- Escribir o actualizar `db/migrations/*.sql` en el repo.
- Indicar pasos para que el usuario ejecute en el panel o con su CLI.

## Permitido sin pedir permiso cada vez

- Lecturas de diagnóstico (`list_tables`, `SELECT`, advisors) cuando el usuario pide verificar o depurar — aun así, no modificar nada.
- Código de la app (Server Actions, tipos); eso no es la base remota.

## Rollback

Si el usuario pide deshacer un módulo, entregar SQL de rollback en archivo o en el chat para revisión; no aplicarlo en remoto sin el mismo permiso explícito.
