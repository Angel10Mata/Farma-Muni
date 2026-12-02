"use client";

import { useState } from "react";
import { Check, Save } from "lucide";
import { Shield, Key, Loader2, Building2 } from "lucide-react";
import Image from "next/image";
import { APP_LOGO_PATH, APP_NAME } from "@/lib/app-config";
import { Card } from "@/components/ui/card";
import { modulePageCenteredClass } from "@/lib/module-layout";
import { ModuleHeaderBackButton } from "@/components/(base)/layout/ModuleHeaderBackButton";
import { SigetActionButton, sigetAccent } from "@/components/ui/siget-action-button";
import {
  ModalField,
  ModalInput,
  ModalLabel,
  ModalTextarea,
} from "@/components/ui/general-modal";
import { useAppSettings, useUpdateAppSettings } from "./hooks";
import type { AppSettingsUpdate } from "./zod";

function ConfiguracionesFormulario({
  settings,
  isPending,
  updateSettings,
}: {
  settings: AppSettingsUpdate | null | undefined;
  isPending: boolean;
  updateSettings: ReturnType<typeof useUpdateAppSettings>["mutate"];
}) {
  const [requireAuth, setRequireAuth] = useState(
    settings?.require_device_authorization ?? false,
  );
  const [enablePasskeys, setEnablePasskeys] = useState(
    settings?.enable_passkeys ?? false,
  );
  const [farmaciaNombre, setFarmaciaNombre] = useState(
    settings?.farmacia_nombre ?? "FarmaMuni",
  );
  const [farmaciaDireccion, setFarmaciaDireccion] = useState(
    settings?.farmacia_direccion ?? "",
  );
  const [farmaciaTelefono, setFarmaciaTelefono] = useState(
    settings?.farmacia_telefono ?? "",
  );
  const [diasCredito, setDiasCredito] = useState(settings?.dias_credito ?? 30);
  const [margenGanancia, setMargenGanancia] = useState(
    settings?.margen_ganancia_pct ?? 30,
  );
  const [margenMinimo, setMargenMinimo] = useState(
    settings?.margen_minimo_pct ?? 10,
  );

  const payloadBase = () => ({
    id: settings?.id,
    require_device_authorization: requireAuth,
    enable_passkeys: enablePasskeys,
    farmacia_nombre: farmaciaNombre.trim() || "FarmaMuni",
    farmacia_direccion: farmaciaDireccion.trim() || null,
    farmacia_telefono: farmaciaTelefono.trim() || null,
    dias_credito: diasCredito,
    margen_ganancia_pct: margenGanancia,
    margen_minimo_pct: margenMinimo,
  });

  const handleAuthChange = (checked: boolean) => {
    setRequireAuth(checked);
    updateSettings({ ...payloadBase(), require_device_authorization: checked });
  };

  const handlePasskeysChange = (checked: boolean) => {
    setEnablePasskeys(checked);
    updateSettings({ ...payloadBase(), enable_passkeys: checked });
  };

  const guardarFarmacia = () => {
    if (margenMinimo > margenGanancia) {
      return;
    }
    updateSettings(payloadBase());
  };

  return (
    <Card className="bg-white border border-border shadow-sm overflow-hidden w-full">
      <div className="p-6 space-y-6">
        <div className="flex items-center justify-between gap-4 p-4 rounded-xl border border-border/50 bg-background hover:bg-accent/50 transition-colors">
          <div className="flex items-center gap-4">
            <div className="p-2.5 bg-amber-500/10 rounded-lg">
              <Shield className="size-5 text-amber-500" />
            </div>
            <div className="space-y-0.5 text-left">
              <h3 className="text-base font-semibold text-foreground">
                Autorización de dispositivos
              </h3>
              <p className="text-xs text-texto-tenue">
                Requerir aprobación manual para nuevos dispositivos.
              </p>
            </div>
          </div>
          <label className="relative inline-flex items-center cursor-pointer">
            <input
              type="checkbox"
              className="sr-only peer"
              checked={requireAuth}
              disabled={isPending}
              onChange={(e) => handleAuthChange(e.target.checked)}
            />
            <div className="w-11 h-6 bg-muted border border-border peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-blue-600"></div>
          </label>
        </div>

        <div className="flex items-center justify-between gap-4 p-4 rounded-xl border border-border/50 bg-background hover:bg-accent/50 transition-colors">
          <div className="flex items-center gap-4">
            <div className="p-2.5 bg-purple-500/10 rounded-lg">
              <Key className="size-5 text-purple-500" />
            </div>
            <div className="space-y-0.5 text-left">
              <h3 className="text-base font-semibold text-foreground">
                Habilitar Passkeys
              </h3>
              <p className="text-xs text-texto-tenue">
                Permitir el inicio de sesión sin contraseña.
              </p>
            </div>
          </div>
          <label className="relative inline-flex items-center cursor-pointer">
            <input
              type="checkbox"
              className="sr-only peer"
              checked={enablePasskeys}
              disabled={isPending}
              onChange={(e) => handlePasskeysChange(e.target.checked)}
            />
            <div className="w-11 h-6 bg-muted border border-border peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-blue-600"></div>
          </label>
        </div>

        <div className="p-4 rounded-xl border border-border/50 bg-background space-y-4 text-left">
          <div className="flex items-center gap-3">
            <div className="p-2.5 bg-[#2c5f9b]/10 rounded-lg">
              <Building2 className="size-5 text-[#2c5f9b]" />
            </div>
            <div>
              <h3 className="text-base font-semibold text-foreground">
                Datos del recibo
              </h3>
              <p className="text-xs text-texto-tenue">
                Nombre, dirección y teléfono que aparecen en el ticket de venta.
              </p>
            </div>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <ModalField>
              <ModalLabel>Nombre de la farmacia</ModalLabel>
              <ModalInput
                value={farmaciaNombre}
                onChange={(e) => setFarmaciaNombre(e.target.value)}
                disabled={isPending}
              />
            </ModalField>
            <ModalField>
              <ModalLabel>Teléfono</ModalLabel>
              <ModalInput
                value={farmaciaTelefono}
                onChange={(e) => setFarmaciaTelefono(e.target.value)}
                disabled={isPending}
              />
            </ModalField>
            <ModalField className="sm:col-span-2">
              <ModalLabel>Dirección</ModalLabel>
              <ModalTextarea
                value={farmaciaDireccion}
                onChange={(e) => setFarmaciaDireccion(e.target.value)}
                disabled={isPending}
                rows={2}
              />
            </ModalField>
            <ModalField>
              <ModalLabel>Días de crédito (morosidad)</ModalLabel>
              <ModalInput
                type="number"
                min={1}
                max={365}
                value={diasCredito}
                onChange={(e) =>
                  setDiasCredito(Math.max(1, Number(e.target.value) || 30))
                }
                disabled={isPending}
              />
            </ModalField>
            <ModalField>
              <ModalLabel>Margen de ganancia sugerido (%)</ModalLabel>
              <ModalInput
                type="number"
                min={0}
                max={500}
                step={0.1}
                value={margenGanancia}
                onChange={(e) =>
                  setMargenGanancia(
                    Math.min(500, Math.max(0, Number(e.target.value) || 0)),
                  )
                }
                disabled={isPending}
              />
            </ModalField>
            <ModalField>
              <ModalLabel>Margen mínimo (%)</ModalLabel>
              <ModalInput
                type="number"
                min={0}
                max={500}
                step={0.1}
                value={margenMinimo}
                onChange={(e) =>
                  setMargenMinimo(
                    Math.min(500, Math.max(0, Number(e.target.value) || 0)),
                  )
                }
                disabled={isPending}
              />
            </ModalField>
          </div>
          {margenMinimo > margenGanancia ? (
            <p className="text-xs font-bold text-red-500">
              El margen mínimo no puede ser mayor que el margen de ganancia
              sugerido.
            </p>
          ) : null}
          <div className="flex justify-end pt-1">
            <SigetActionButton
              label="Guardar"
              accentColor={sigetAccent.guardar}
              morphFrom={Save}
              morphTo={Check}
              onClick={guardarFarmacia}
              disabled={isPending || margenMinimo > margenGanancia}
              ariaLabel="Guardar datos de farmacia, crédito y márgenes"
              className="w-auto shrink-0"
            />
          </div>
        </div>
      </div>
    </Card>
  );
}

export default function VerConfiguraciones() {
  const { data: settings, isLoading, isError } = useAppSettings();
  const { mutate: updateSettings, isPending } = useUpdateAppSettings();

  if (isLoading) {
    return (
      <div className="flex items-center justify-center w-full h-40">
        <Loader2 className="w-8 h-8 animate-spin text-texto-tenue" />
      </div>
    );
  }

  if (isError) {
    return (
      <div className="p-4 text-red-500 bg-red-50 rounded-lg font-medium">
        Error al cargar los ajustes del sistema.
      </div>
    );
  }

  const formKey = [
    settings?.id ?? "default",
    settings?.require_device_authorization ?? false,
    settings?.enable_passkeys ?? false,
    settings?.farmacia_nombre ?? "",
    settings?.farmacia_direccion ?? "",
    settings?.farmacia_telefono ?? "",
    settings?.dias_credito ?? 30,
    settings?.margen_ganancia_pct ?? 30,
    settings?.margen_minimo_pct ?? 10,
  ].join("|");

  return (
    <div className={modulePageCenteredClass}>
      <div className="w-full flex justify-center mb-4">
        <Image
          src={APP_LOGO_PATH}
          alt={APP_NAME}
          width={160}
          height={160}
          className="h-28 w-28 object-contain md:h-32 md:w-32"
        />
      </div>

      <div className="flex flex-col gap-1 w-full text-center items-center">
        <div className="flex items-center gap-3">
          <ModuleHeaderBackButton size="sm" />
          <h1 className="text-3xl font-bold tracking-tighter text-foreground">
            Configuraciones
          </h1>
        </div>
        <p className="text-sm text-texto-tenue ml-0.5">
          Ajustes generales del sistema y seguridad.
        </p>
      </div>

      <ConfiguracionesFormulario
        key={formKey}
        settings={settings}
        isPending={isPending}
        updateSettings={updateSettings}
      />
    </div>
  );
}
