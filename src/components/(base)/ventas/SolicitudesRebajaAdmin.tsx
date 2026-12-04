"use client";

import { useMemo, useState } from "react";
import { useSearchParams, useRouter } from "next/navigation";
import {
  Check as CheckNode,
  X as XNode,
} from "lucide";
import { fmtQ } from "@/lib/utils";
import { formatFechaHora24Gt } from "@/lib/fechas-gt";
import { useUserContext } from "@/components/(base)/providers/UserProvider";
import {
  ModalFooter,
  ModalShell,
  ModalField,
  ModalLabel,
  ModalTextarea,
} from "@/components/ui/general-modal";
import { SigetActionButton, sigetAccent } from "@/components/ui/siget-action-button";
import {
  useAprobarSolicitudRebaja,
  useRechazarSolicitudRebaja,
  useSolicitudesRebajaPendientes,
} from "./lib/hooks";
import { esRebajaDePrecio, precioReferenciaRebajaPayload } from "./lib/helpers";
import { SolicitudRebajaPayloadSchema } from "./lib/zod";

type SolicitudRow = {
  id: string;
  solicitante_id: string;
  estado: string;
  payload: unknown;
  created_at: string;
};

export function SolicitudesRebajaAdmin() {
  const { realRole } = useUserContext();
  const isAdmin = ["admin", "super"].includes(realRole);
  const searchParams = useSearchParams();
  const router = useRouter();
  const rebajaQuery = searchParams.get("rebaja");

  const { data: solicitudes = [], isLoading } = useSolicitudesRebajaPendientes(isAdmin);
  const aprobar = useAprobarSolicitudRebaja();
  const rechazar = useRechazarSolicitudRebaja();

  const [detalleOverride, setDetalleOverride] = useState<string | null | undefined>(undefined);
  const [motivoRechazo, setMotivoRechazo] = useState("");
  const detalleId =
    detalleOverride !== undefined
      ? detalleOverride
      : isAdmin && rebajaQuery
        ? rebajaQuery
        : null;
  const setDetalleId = (id: string | null) => setDetalleOverride(id);

  // Datos de la solicitud abierta
  const solicitudActiva = useMemo(() => {
    if (!detalleId) return null;
    return (solicitudes as SolicitudRow[]).find((s) => s.id === detalleId) ?? null;
  }, [detalleId, solicitudes]);

  const payloadParsed = useMemo(() => {
    if (!solicitudActiva) return null;
    const parsed = SolicitudRebajaPayloadSchema.safeParse(solicitudActiva.payload);
    return parsed.success ? parsed.data : null;
  }, [solicitudActiva]);

  const cerrarDetalle = () => {
    setDetalleId(null);
    setMotivoRechazo("");
    if (rebajaQuery) {
      router.replace("/farmamuni/ventas");
    }
  };

  if (!isAdmin) return null;

  const pendientes = solicitudes as SolicitudRow[];

  // Revisión de rebajas
  return (
    <>
      <ModalShell
        open={!!detalleId}
        onClose={cerrarDetalle}
        title="Autorizar rebaja de precios"
        subtitle={
          solicitudActiva
            ? `Solicitud · ${formatFechaHora24Gt(solicitudActiva.created_at)}`
            : undefined
        }
        maxWidth="max-w-2xl"
      >
        {!solicitudActiva || !payloadParsed ? (
          <p className="text-sm text-slate-600 dark:text-slate-400">
            {detalleId && !solicitudActiva
              ? "La solicitud ya no está pendiente o no se encontró."
              : "Cargando detalle…"}
          </p>
        ) : (
          <>
            <div className="space-y-3">
              <div className="flex flex-wrap gap-4 text-sm">
                <span className="font-bold text-slate-700 dark:text-slate-200">
                  Total: {fmtQ(payloadParsed.total)}
                </span>
                <span className="text-slate-500">Tipo: {payloadParsed.tipo_venta}</span>
              </div>
              {payloadParsed.observaciones ? (
                <p className="text-sm rounded-xl bg-zinc-100 dark:bg-zinc-800/80 px-3 py-2 text-slate-700 dark:text-slate-200">
                  <span className="font-bold">Observación: </span>
                  {payloadParsed.observaciones}
                </p>
              ) : null}
              <div className="border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
                <table className="w-full text-sm">
                  <thead className="bg-zinc-100 dark:bg-zinc-800 text-left">
                    <tr>
                      <th className="px-3 py-2 font-bold">Producto</th>
                      <th className="px-3 py-2 font-bold text-right">Cant.</th>
                      <th className="px-3 py-2 font-bold text-right">P. venta</th>
                      <th className="px-3 py-2 font-bold text-right">Aplicado</th>
                    </tr>
                  </thead>
                  <tbody>
                    {payloadParsed.items.map((item, itemIdx) => {
                      const ref = precioReferenciaRebajaPayload(item);
                      const rebaja = esRebajaDePrecio(item.precio_aplicado, ref);
                      return (
                        <tr
                          key={`${item.producto_id}-${item.lote_id ?? itemIdx}`}
                          className="border-t border-slate-200 dark:border-slate-800"
                        >
                          <td className="px-3 py-2">{item.producto_nombre}</td>
                          <td className="px-3 py-2 text-right">{item.cantidad}</td>
                          <td className="px-3 py-2 text-right">{fmtQ(ref)}</td>
                          <td
                            className={`px-3 py-2 text-right font-bold ${rebaja ? "text-amber-600 dark:text-amber-400" : ""}`}
                          >
                            {fmtQ(item.precio_aplicado)}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
              <ModalField>
                <ModalLabel>Motivo de rechazo (opcional)</ModalLabel>
                <ModalTextarea
                  value={motivoRechazo}
                  onChange={(e) => setMotivoRechazo(e.target.value)}
                  rows={2}
                  placeholder="Indica al vendedor por qué no se autoriza"
                />
              </ModalField>
            </div>
            <ModalFooter>
              <SigetActionButton
                label="Rechazar"
                accentColor={sigetAccent.quitar}
                morphFrom={XNode}
                morphTo={XNode}
                morphOnHover={false}
                disabled={rechazar.isPending || aprobar.isPending}
                onClick={async () => {
                  if (!detalleId) return;
                  const res = await rechazar.mutateAsync({
                    solicitudId: detalleId,
                    motivo: motivoRechazo,
                  });
                  if (res.success) cerrarDetalle();
                }}
                className="w-auto shrink-0"
              />
              <SigetActionButton
                label="Aprobar"
                accentColor={sigetAccent.guardar}
                morphFrom={CheckNode}
                morphTo={CheckNode}
                morphOnHover={false}
                disabled={rechazar.isPending || aprobar.isPending}
                ariaBusy={aprobar.isPending}
                onClick={async () => {
                  if (!detalleId) return;
                  const res = await aprobar.mutateAsync(detalleId);
                  if (res.success) cerrarDetalle();
                }}
                className="w-auto shrink-0"
              />
            </ModalFooter>
          </>
        )}
      </ModalShell>
    </>
  );
}
