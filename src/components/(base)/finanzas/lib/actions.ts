"use server";

import { createClient } from "@/utils/supabase/server";
import { revalidatePath } from "next/cache";
import {
  registrarMovimientoSchema,
  type TransaccionFinanciera,
  type ResumenFinanciero,
  type FiltroTipo,
  type CuentaPorCobrar,
  type CuentaPorPagar,
} from "./zod";
import { requireFinanzas } from "@/lib/auth-guards";
import { enLotes, traerTodo } from "@/lib/reportes/paginacion";
import {
  calcularRangoPeriodoAnterior,
  construirReporteIngresosEgresos,
  normalizarTipoMovimientoFinanza,
  type ReferenciasFinanzas,
  type ReporteIngresosEgresos,
} from "./reporte-ingresos-egresos";
import { MotivoModificacionVentaSchema } from "@/components/(base)/ventas/lib/zod";
import { modalActionMessage } from "@/components/ui/modal-toast";
import {
  diasRestantesCredito,
  fechaVenceCreditoDesdeVenta,
} from "@/components/(base)/creditos/lib/creditos-reporte-helpers";

// Utilidades internas
const FINANZAS_PATH = "/farmamuni/finanzas";
const DEFAULT_PAGE_SIZE = 50;
const MAX_PAGE_SIZE = 200;
const GRAFICA_MOVIMIENTOS_LIMIT = 2500;

function toErrorMessage(error: unknown, fallback: string): string {
  if (error instanceof Error) return error.message;
  return fallback;
}

function sanitizeSearchTerm(term: string): string {
  return term.trim().replace(/[%_,]/g, (match) => `\\${match}`);
}

function rpcFinanzasNoDisponible(message: string): boolean {
  return (
    message.includes("schema cache") ||
    message.includes("Could not find the function")
  );
}

function ventaEsCreditoFinanzas(tipoVenta: string | null | undefined): boolean {
  const t = (tipoVenta ?? "").trim().toLowerCase();
  return t === "crédito" || t === "credito";
}

function ventaAnuladaFinanzas(estado: string | null | undefined): boolean {
  return (estado ?? "activa") === "anulada";
}

function parseMotivoReverso(motivo: string): string {
  const parsed = MotivoModificacionVentaSchema.safeParse(motivo);
  if (!parsed.success) {
    throw new Error("El motivo es obligatorio (mínimo 5 caracteres).");
  }
  return parsed.data;
}

function mensajeErrorRpcReversarMovimiento(message: string): string {
  const m = message.toUpperCase();
  if (m.includes("FORBIDDEN")) {
    return "No tienes permiso para reversar movimientos.";
  }
  if (m.includes("MOTIVO_REQUERIDO")) {
    return "El motivo del reverso es obligatorio (mínimo 5 caracteres).";
  }
  if (m.includes("NO_ENCONTRADA")) {
    return "No se encontró el movimiento.";
  }
  if (m.includes("ES_REVERSO")) {
    return "No se puede reversar un movimiento que ya es un reverso.";
  }
  if (m.includes("YA_REVERSADO")) {
    return "Este movimiento ya fue reversado.";
  }
  if (m.includes("USAR_ANULAR_VENTA")) {
    return "Este ingreso pertenece a una venta: anula la venta desde Ventas.";
  }
  return message || "No se pudo reversar el movimiento.";
}

// Fallback sin RPC
async function listarCuentasPorCobrarFallback(
  supabase: Awaited<ReturnType<typeof createClient>>,
): Promise<CuentaPorCobrar[]> {
  const { data: ventas, error } = await supabase
    .from("ventas")
    .select(
      "id, cliente_id, numero_recibo, created_at, total, estado, tipo_venta, fecha_credito_vencimiento, ven_clientes(nombre)",
    )
    .not("cliente_id", "is", null);

  if (error) throw new Error(error.message);

  const creditoVentas = (ventas ?? []).filter(
    (v) =>
      ventaEsCreditoFinanzas(v.tipo_venta as string) &&
      !ventaAnuladaFinanzas(v.estado as string | null) &&
      v.cliente_id,
  );

  const ventaIds = creditoVentas.map((v) => v.id as string);
  const cobradoPorVenta = new Map<string, number>();

  const CHUNK = 200;
  for (let i = 0; i < ventaIds.length; i += CHUNK) {
    const chunk = ventaIds.slice(i, i + CHUNK);
    const { data: txs, error: txError } = await supabase
      .from("fin_transacciones")
      .select("venta_id, monto, categoria")
      .in("venta_id", chunk)
      .in("categoria", ["abono_cliente", "venta"]);

    if (txError) throw new Error(txError.message);

    for (const tx of txs ?? []) {
      if (!tx.venta_id) continue;
      const prev = cobradoPorVenta.get(tx.venta_id) ?? 0;
      cobradoPorVenta.set(tx.venta_id, prev + Number(tx.monto));
    }
  }

  const resultado: CuentaPorCobrar[] = [];

  for (const v of creditoVentas) {
    const total = Number(v.total) || 0;
    const totalCobrado = cobradoPorVenta.get(v.id as string) ?? 0;
    const saldo = Math.max(0, total - totalCobrado);
    if (saldo <= 0) continue;

    const cliente = v.ven_clientes as { nombre?: string } | null;
    const fechaVence = fechaVenceCreditoDesdeVenta(
      v.created_at as string,
      v.fecha_credito_vencimiento as string | null | undefined,
    );
    resultado.push({
      venta_id: v.id as string,
      cliente_id: v.cliente_id as string,
      cliente_nombre: cliente?.nombre?.trim() || "Cliente sin nombre",
      numero_recibo:
        v.numero_recibo != null ? String(v.numero_recibo) : null,
      fecha_venta: v.created_at as string,
      total,
      total_cobrado: totalCobrado,
      saldo_pendiente: saldo,
      fecha_vencimiento_credito: fechaVence,
      dias_restantes: diasRestantesCredito(
        v.created_at as string,
        v.fecha_credito_vencimiento as string | null | undefined,
      ),
    });
  }

  resultado.sort(
    (a, b) =>
      new Date(b.fecha_venta).getTime() - new Date(a.fecha_venta).getTime(),
  );

  return resultado;
}

async function listarCuentasPorPagarFallback(
  supabase: Awaited<ReturnType<typeof createClient>>,
): Promise<CuentaPorPagar[]> {
  const { data: compras, error } = await supabase
    .from("inv_compras")
    .select(
      "id, proveedor_id, created_at, total, numero_factura, fecha_vencimiento_pago, inv_proveedores(nombre)",
    );

  if (error) throw new Error(error.message);

  const compraIds = (compras ?? []).map((c) => c.id as string);
  const pagadoPorCompra = new Map<string, number>();

  const CHUNK = 200;
  for (let i = 0; i < compraIds.length; i += CHUNK) {
    const chunk = compraIds.slice(i, i + CHUNK);
    const { data: txs, error: txError } = await supabase
      .from("fin_transacciones")
      .select("compra_id, monto, categoria")
      .in("compra_id", chunk)
      .in("categoria", ["pago_proveedor", "compra"]);

    if (txError) throw new Error(txError.message);

    for (const tx of txs ?? []) {
      if (!tx.compra_id) continue;
      const prev = pagadoPorCompra.get(tx.compra_id) ?? 0;
      pagadoPorCompra.set(tx.compra_id, prev + Number(tx.monto));
    }
  }

  const resultado: CuentaPorPagar[] = [];

  for (const c of compras ?? []) {
    const total = Number(c.total) || 0;
    const totalPagado = pagadoPorCompra.get(c.id as string) ?? 0;
    const saldo = Math.max(0, total - totalPagado);
    if (saldo <= 0) continue;

    const prov = c.inv_proveedores as { nombre?: string } | null;
    resultado.push({
      compra_id: c.id as string,
      proveedor_id: c.proveedor_id as string,
      proveedor_nombre: prov?.nombre?.trim() || "Proveedor sin nombre",
      numero_factura: (c.numero_factura as string | null) ?? null,
      fecha_compra: c.created_at as string,
      fecha_vencimiento_pago: (c.fecha_vencimiento_pago as string | null) ?? null,
      total,
      total_pagado: totalPagado,
      saldo_pendiente: saldo,
    });
  }

  resultado.sort(
    (a, b) =>
      new Date(b.fecha_compra).getTime() - new Date(a.fecha_compra).getTime(),
  );

  return resultado;
}

// Parámetros de listado
export interface ObtenerMovimientosParams {
  page?: number;
  pageSize?: number;
  tipo?: FiltroTipo;
  search?: string;
  desde?: string;
  hasta?: string;
}

export interface ObtenerMovimientosResult {
  data: TransaccionFinanciera[];
  count: number;
  page: number;
  pageSize: number;
  debug?: unknown;
}

// Movimientos y resumen
export async function obtenerMovimientosFinancieros(
  params: ObtenerMovimientosParams = {}
): Promise<ObtenerMovimientosResult> {
  const page = Math.max(1, params.page ?? 1);
  const pageSize = Math.min(MAX_PAGE_SIZE, Math.max(1, params.pageSize ?? DEFAULT_PAGE_SIZE));
  const tipo = params.tipo ?? "todos";
  const search = params.search ?? "";
  const desde = params.desde;
  const hasta = params.hasta;

  try {
    const supabase = await createClient();

    const from = (page - 1) * pageSize;
    const to = from + pageSize - 1;

    let query = supabase
      .from("fin_transacciones")
      .select("*", { count: "exact" })
      .order("created_at", { ascending: false })
      .range(from, to);

    if (tipo !== "todos") {
      query = query.eq("tipo_movimiento", tipo);
    }
    
    if (desde) {
      query = query.gte("created_at", desde);
    }
    if (hasta) {
      query = query.lte("created_at", hasta);
    }

    if (search.trim().length > 0) {
      const term = sanitizeSearchTerm(search);
      query = query.or(`descripcion.ilike.%${term}%,categoria.ilike.%${term}%`);
    }

    const { data, error, count } = await query;

    if (error) {
      if (error.code === 'PGRST103' || error.message.includes("Requested range not satisfiable")) {
        return {
          data: [],
          count: 0,
          page,
          pageSize,
        };
      }
      throw new Error(error.message);
    }

    return {
      data: (data ?? []) as TransaccionFinanciera[],
      count: count ?? 0,
      page,
      pageSize,
    };
  } catch (error: unknown) {
    console.error("Error en obtenerMovimientosFinancieros:", error);
    throw new Error(
      toErrorMessage(error, "No se pudieron cargar los movimientos financieros.")
    );
  }
}

export async function obtenerMovimientosGraficaFinanzas(
  params: Pick<ObtenerMovimientosParams, "tipo" | "search" | "desde" | "hasta"> = {},
): Promise<TransaccionFinanciera[]> {
  const tipo = params.tipo ?? "todos";
  const search = params.search ?? "";
  const desde = params.desde;
  const hasta = params.hasta;

  try {
    const supabase = await createClient();

    let query = supabase
      .from("fin_transacciones")
      .select("*")
      .order("created_at", { ascending: true })
      .limit(GRAFICA_MOVIMIENTOS_LIMIT);

    if (tipo !== "todos") {
      query = query.eq("tipo_movimiento", tipo);
    }
    if (desde) {
      query = query.gte("created_at", desde);
    }
    if (hasta) {
      query = query.lte("created_at", hasta);
    }
    if (search.trim().length > 0) {
      const term = sanitizeSearchTerm(search);
      query = query.or(`descripcion.ilike.%${term}%,categoria.ilike.%${term}%`);
    }

    const { data, error } = await query;
    if (error) throw new Error(error.message);

    return (data ?? []) as TransaccionFinanciera[];
  } catch (error: unknown) {
    console.error("Error en obtenerMovimientosGraficaFinanzas:", error);
    throw new Error(
      toErrorMessage(error, "No se pudieron cargar los datos para las gráficas."),
    );
  }
}

export async function obtenerResumenFinanciero(desde?: string, hasta?: string): Promise<ResumenFinanciero> {
  try {
    const supabase = await createClient();

    let query = supabase.from("fin_transacciones").select("tipo_movimiento, monto");

    if (desde) query = query.gte("created_at", desde);
    if (hasta) query = query.lte("created_at", hasta);

    const { data, error } = await query;

    if (error) throw new Error(error.message);

    let total_ingresos = 0;
    let total_egresos = 0;

    for (const row of (data || [])) {
      if (row.tipo_movimiento === 'INGRESO' || row.tipo_movimiento === 'ingreso') total_ingresos += Number(row.monto);
      if (row.tipo_movimiento === 'EGRESO' || row.tipo_movimiento === 'egreso') total_egresos += Number(row.monto);
    }

    return {
      total_ingresos,
      total_egresos,
      balance: total_ingresos - total_egresos,
    };
  } catch (error: unknown) {
    console.error("Error en obtenerResumenFinanciero:", error);
    throw new Error(toErrorMessage(error, "No se pudo calcular el resumen financiero."));
  }
}

// Registrar y anular movimientos
export async function registrarMovimiento(
  input: unknown
): Promise<{ success: true; data: TransaccionFinanciera } | { success: false; error: string }> {
  try {
    const guard = await requireFinanzas();
    if (!guard.ok) {
      return {
        success: false,
        error: modalActionMessage(
          guard.code,
          "No se pudo registrar el movimiento.",
        ),
      };
    }
    const { supabase, user } = guard;

    const parsed = registrarMovimientoSchema.safeParse(input);

    if (!parsed.success) {
      const firstIssue = parsed.error.issues[0];
      throw new Error(firstIssue?.message ?? "Datos del movimiento inválidos.");
    }

    const payload = parsed.data;

    const { data, error } = await supabase
      .from("fin_transacciones")
      .insert({
        tipo_movimiento: payload.tipo_movimiento,
        categoria: payload.categoria,
        monto: payload.monto,
        descripcion: payload.descripcion,
        fecha_movimiento: payload.fecha_movimiento ?? new Date().toISOString(),
        usuario_id: user.id,
        venta_id: payload.tipo_movimiento === "ingreso" ? payload.venta_id ?? null : null,
        compra_id: payload.tipo_movimiento === "egreso" ? payload.compra_id ?? null : null,
        gasto_fijo_id:
          payload.tipo_movimiento === "egreso" ? payload.gasto_fijo_id ?? null : null,
      })
      .select()
      .single();

    if (error) throw new Error(error.message);
    if (!data) throw new Error("No se recibió confirmación del registro.");

    revalidatePath(FINANZAS_PATH);
    return { success: true, data: data as TransaccionFinanciera };
  } catch (error: unknown) {
    console.error("Error al registrar movimiento:", error);
    return { success: false, error: toErrorMessage(error, "No se pudo registrar el movimiento.") };
  }
}

export async function reversarMovimiento(
  id: string,
  motivo: string,
): Promise<{ success: true } | { success: false; error: string }> {
  try {
    if (!id || typeof id !== "string") {
      throw new Error("ID de movimiento inválido.");
    }

    const guard = await requireFinanzas();
    if (!guard.ok) {
      return {
        success: false,
        error: modalActionMessage(
          guard.code,
          "No se pudo reversar el movimiento.",
        ),
      };
    }
    const { supabase } = guard;
    const motivoLimpio = parseMotivoReverso(motivo);

    const { error: rpcError } = await supabase.rpc("reversar_movimiento", {
      p_mov_id: id,
      p_motivo: motivoLimpio,
    });

    if (rpcError) {
      return {
        success: false,
        error: mensajeErrorRpcReversarMovimiento(rpcError.message),
      };
    }

    revalidatePath(FINANZAS_PATH);
    revalidatePath("/farmamuni/ventas");
    revalidatePath("/farmamuni/proveedores");
    return { success: true };
  } catch (error: unknown) {
    console.error("Error al reversar movimiento:", error);
    return {
      success: false,
      error: toErrorMessage(error, "No se pudo reversar el movimiento."),
    };
  }
}

export async function eliminarMovimiento(
  id: string,
  motivo: string,
): Promise<{ success: true } | { success: false; error: string }> {
  return reversarMovimiento(id, motivo);
}

// Cuentas por cobrar y por pagar
export async function obtenerCuentasPorCobrar(): Promise<CuentaPorCobrar[]> {
  try {
    const supabase = await createClient();
    const { data, error } = await supabase.rpc("fin_cuentas_por_cobrar");

    if (error) {
      if (rpcFinanzasNoDisponible(error.message ?? "")) {
        return await listarCuentasPorCobrarFallback(supabase);
      }
      throw new Error(error.message);
    }
    return (data ?? []) as CuentaPorCobrar[];
  } catch (error: unknown) {
    console.error("Error en obtenerCuentasPorCobrar:", error);
    throw new Error("No se pudieron cargar las cuentas por cobrar.");
  }
}

async function listarMovimientosFinanzasRango(
  supabase: Awaited<ReturnType<typeof createClient>>,
  desde: string,
  hasta: string,
): Promise<TransaccionFinanciera[]> {
  const filas = await traerTodo<TransaccionFinanciera>(async (from, to) => {
    const { data, error } = await supabase
      .from("fin_transacciones")
      .select("*")
      .gte("created_at", desde)
      .lte("created_at", hasta)
      .order("created_at", { ascending: true })
      .range(from, to);
    return { data, error };
  });

  return filas.map((row) => ({
    ...row,
    tipo_movimiento: normalizarTipoMovimientoFinanza(row.tipo_movimiento),
  }));
}

async function cargarReferenciasFinanzas(
  supabase: Awaited<ReturnType<typeof createClient>>,
  movimientos: readonly TransaccionFinanciera[],
): Promise<ReferenciasFinanzas> {
  const ventaIds = [
    ...new Set(
      movimientos.map((m) => m.venta_id).filter((id): id is string => Boolean(id)),
    ),
  ];
  const compraIds = [
    ...new Set(
      movimientos.map((m) => m.compra_id).filter((id): id is string => Boolean(id)),
    ),
  ];

  const recibosPorVenta = new Map<string, string>();
  const facturasPorCompra = new Map<string, string>();

  for (const lote of enLotes(ventaIds)) {
    const { data, error } = await supabase
      .from("ventas")
      .select("id, numero_recibo")
      .in("id", lote);
    if (error) throw new Error(error.message);
    for (const row of data ?? []) {
      const id = row.id as string;
      const recibo = row.numero_recibo != null ? String(row.numero_recibo) : "";
      if (recibo) recibosPorVenta.set(id, recibo);
    }
  }

  for (const lote of enLotes(compraIds)) {
    const { data, error } = await supabase
      .from("inv_compras")
      .select("id, numero_factura")
      .in("id", lote);
    if (error) throw new Error(error.message);
    for (const row of data ?? []) {
      const id = row.id as string;
      const factura = (row.numero_factura as string | null)?.trim();
      if (factura) facturasPorCompra.set(id, factura);
    }
  }

  return { recibosPorVenta, facturasPorCompra };
}

export async function obtenerReporteIngresosEgresos(
  desde: string,
  hasta: string,
): Promise<
  | { success: true; data: ReporteIngresosEgresos }
  | { success: false; error: string }
> {
  try {
    if (!desde || !hasta) {
      return { success: false, error: "Selecciona un período válido." };
    }

    const guard = await requireFinanzas();
    if (!guard.ok) {
      return {
        success: false,
        error:
          guard.code === "UNAUTHORIZED"
            ? "Sesión no válida o expirada."
            : "No tienes permiso para exportar este informe.",
      };
    }

    const { supabase, user } = guard;
    const { data: perfil } = await supabase
      .from("profiles")
      .select("nombre")
      .eq("id", user.id)
      .maybeSingle();
    const generadoPor = perfil?.nombre?.trim() || "Usuario";

    const anterior = calcularRangoPeriodoAnterior(desde, hasta);
    if (!anterior) {
      return { success: false, error: "No se pudo calcular el período anterior." };
    }

    const [movimientos, movimientosAnterior] = await Promise.all([
      listarMovimientosFinanzasRango(supabase, desde, hasta),
      listarMovimientosFinanzasRango(supabase, anterior.desde, anterior.hasta),
    ]);

    const referencias = await cargarReferenciasFinanzas(
      supabase,
      [...movimientos, ...movimientosAnterior],
    );

    const data = construirReporteIngresosEgresos({
      movimientos,
      movimientosAnterior,
      desde,
      hasta,
      desdeAnterior: anterior.desde,
      hastaAnterior: anterior.hasta,
      referencias,
      generadoPor,
    });

    return { success: true, data };
  } catch (error: unknown) {
    console.error("Error en obtenerReporteIngresosEgresos:", error);
    return {
      success: false,
      error: toErrorMessage(error, "No se pudo generar el informe de ingresos y egresos."),
    };
  }
}

export async function obtenerCuentasPorPagar(): Promise<CuentaPorPagar[]> {
  try {
    const supabase = await createClient();
    const { data, error } = await supabase.rpc("fin_cuentas_por_pagar");

    if (error) {
      if (rpcFinanzasNoDisponible(error.message ?? "")) {
        return await listarCuentasPorPagarFallback(supabase);
      }
      throw new Error(error.message);
    }
    return (data ?? []) as CuentaPorPagar[];
  } catch (error: unknown) {
    console.error("Error en obtenerCuentasPorPagar:", error);
    throw new Error("No se pudieron cargar las cuentas por pagar.");
  }
}
