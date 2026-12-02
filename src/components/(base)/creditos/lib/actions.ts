"use server";

import { createClient } from "@/utils/supabase/server";
import { fechaCalendarioGt } from "@/lib/fechas-gt";
import { diasRestantesVencimientoGt } from "@/lib/vencimientos-gt";
import {
  PLAZO_CREDITO_DIAS,
  fechaVenceCreditoDesdeVenta,
} from "./creditos-reporte-helpers";

import type { CreditoResumen, VentaCreditoDetalle } from "./zod";

// Resumen por cliente
export async function obtenerResumenCreditos(): Promise<CreditoResumen[]> {
  try {
    const supabase = await createClient();

    // Clientes
    const { data: clientesData, error: cliError } = await supabase
      .from("ven_clientes")
      .select("*")
      .order("nombre", { ascending: true });

    if (cliError) throw new Error(cliError.message);

    const diasCreditoPlazo = PLAZO_CREDITO_DIAS;
    const hoyCal = fechaCalendarioGt();

    const ventasData: Array<{
      id: string;
      cliente_id: string | null;
      total: number | null;
      tipo_venta: string | null;
      created_at: string;
      fecha_credito_vencimiento: string | null;
    }> = [];
    const PAGE = 500;
    let offset = 0;
    while (true) {
      const { data: page, error: ventasError } = await supabase
        .from("ventas")
        .select("id, cliente_id, total, tipo_venta, created_at, fecha_credito_vencimiento, estado")
        .eq("tipo_venta", "Crédito")
        .neq("estado", "anulada")
        .order("created_at", { ascending: false })
        .range(offset, offset + PAGE - 1);

      if (ventasError) throw new Error(ventasError.message);
      if (!page?.length) break;
      ventasData.push(...page);
      if (page.length < PAGE) break;
      offset += PAGE;
    }

    // Abonos y cargos de esas ventas
    const ventasIds = ventasData ? ventasData.map((v) => String(v.id)) : [];
    type TransaccionCreditoRow = {
      venta_id: string | null;
      monto: number | string | null;
      categoria: string | null;
      fecha_movimiento: string | null;
    };
    let transaccionesData: TransaccionCreditoRow[] = [];

    if (ventasIds.length > 0) {
      // Consultar en lotes
      const CHUNK_SIZE = 200;
      for (let i = 0; i < ventasIds.length; i += CHUNK_SIZE) {
        const chunk = ventasIds.slice(i, i + CHUNK_SIZE);
        const { data: chunkData, error: chunkError } = await supabase
          .from("fin_transacciones")
          .select("venta_id, monto, categoria, fecha_movimiento")
          .in("venta_id", chunk)
          .in("categoria", ["abono_cliente", "venta"]);

        if (chunkError) throw new Error(chunkError.message);
        if (chunkData) {
          transaccionesData = [
            ...transaccionesData,
            ...(chunkData as TransaccionCreditoRow[]),
          ];
        }
      }
    }

    // Agrupar por venta
    const transaccionesPorVenta = new Map<string, TransaccionCreditoRow[]>();
    for (const t of transaccionesData) {
      if (!t.venta_id) continue;
      const current = transaccionesPorVenta.get(t.venta_id) || [];
      current.push(t);
      transaccionesPorVenta.set(t.venta_id, current);
    }

    const clientCreditosMap = new Map<string, CreditoResumen>();

    if (clientesData) {
      clientesData.forEach((row) => {
        clientCreditosMap.set(row.id, {
          cliente_id: row.id,
          nombre: row.nombre || "Cliente sin nombre",
          nit: row.nit || "C/F",
          telefono: row.telefono?.trim() || "No registrado",
          limite_credito: "N/A",
          total_consumido: 0,
          saldo_pendiente: 0,
          estado: "Solventado",
          dias_atraso: 0,
          dias_restantes: diasCreditoPlazo,
          credito_vencido: false,
          monto_credito_vencido: 0,
        });
      });
    }

    if (ventasData) {
      ventasData.forEach((v) => {
        if (!v.cliente_id) return;
        const c = clientCreditosMap.get(v.cliente_id);
        if (!c) return;

        c.total_consumido += v.total || 0;

        const transacciones = transaccionesPorVenta.get(v.id) || [];
        const abonos = transacciones.reduce((sum: number, t) => sum + Number(t.monto ?? 0), 0);

        const saldoVenta = Math.max(0, (v.total || 0) - abonos);
        c.saldo_pendiente += saldoVenta;

        if (saldoVenta > 0) {
          const fechaVenceIso = fechaVenceCreditoDesdeVenta(
            v.created_at,
            v.fecha_credito_vencimiento,
          );
          const diasRestantes = diasRestantesVencimientoGt(fechaVenceIso, hoyCal);
          if (diasRestantes === null) return;

          if (
            c.dias_restantes === undefined ||
            diasRestantes < c.dias_restantes
          ) {
            c.dias_restantes = diasRestantes;
          }

          const diasTranscurridos = diasCreditoPlazo - diasRestantes;
          if (diasTranscurridos > c.dias_atraso) {
            c.dias_atraso = Math.max(0, diasTranscurridos);
          }

          if (diasRestantes < 0) {
            c.credito_vencido = true;
            c.monto_credito_vencido =
              (c.monto_credito_vencido ?? 0) + saldoVenta;
          }
        }
      });
    }

    const resultado: CreditoResumen[] = [];
    clientCreditosMap.forEach((c) => {
      // Solo clientes que alguna vez compraron a crédito
      if (c.total_consumido > 0) {
        if (c.saldo_pendiente <= 0) {
           c.estado = "Solventado";
        } else if (
          c.credito_vencido ||
          (c.dias_restantes ?? diasCreditoPlazo) < 0
        ) {
           c.estado = "Atrasado";
        } else {
           c.estado = "Al día";
        }
        resultado.push(c);
      }
    });

    return resultado;
  } catch (error: unknown) {
    console.error("Error en obtenerResumenCreditos:", error);
    throw new Error("No se pudieron cargar los créditos.");
  }
}

// Historial de un cliente
export async function obtenerDetalleCredito(clienteId: string): Promise<VentaCreditoDetalle[]> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("ventas")
    .select(
      "id, created_at, numero_recibo, tipo_venta, total, estado, observaciones, fecha_credito_vencimiento, fin_transacciones(id, monto, fecha_movimiento, tipo_movimiento, categoria)",
    )
    .eq("cliente_id", clienteId)
    .eq("tipo_venta", "Crédito")
    .neq("estado", "anulada")
    .order("created_at", { ascending: false });

  if (error) {
    throw new Error(error.message);
  }

  return data || [];
}
