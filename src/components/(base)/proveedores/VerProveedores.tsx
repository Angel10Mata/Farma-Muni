"use client";

import { useEffect, useMemo, useState } from "react";
import { Truck } from "lucide-react";
import { toast } from "react-toastify";
import { modalActionMessage } from "@/components/ui/general-modal";
import { cn } from "@/lib/utils";
import {
  modulePillSwitchBtnClass,
  modulePillSwitchShellClass,
} from "@/components/ui/module-pill-switch";
import { modulePageShellFixedClass } from "@/lib/module-layout";
import { ModuleHeaderBackButton } from "@/components/(base)/layout/ModuleHeaderBackButton";
import { CuentasPorPagar } from "./CuentasPorPagar";
import { CatalogoProveedores } from "./CatalogoProveedores";
import { CrearProveedor } from "./forms/Crear";
import { useHistorialCompras, useProveedores } from "./lib/hooks";

const PROVEEDORES_TABS = [
  { id: "proveedores" as const, label: "Proveedores" },
  { id: "cuentas_por_pagar" as const, label: "Por pagar" },
];

type ProveedoresTabId = (typeof PROVEEDORES_TABS)[number]["id"];

export default function VerProveedores() {
  const [activeTab, setActiveTab] = useState<ProveedoresTabId>("proveedores");
  const [isCrearOpen, setIsCrearOpen] = useState(false);

  const {
    data: proveedoresCatalogo = [],
    isLoading: isLoadingProveedoresCatalogo,
    isError: isErrorProveedoresCatalogo,
    error: errorProveedoresCatalogo,
    isFetched: proveedoresCatalogoFetched,
    refetch: refetchProveedoresCatalogo,
  } = useProveedores();

  const { data: compras = [], isLoading: isLoadingCompras, refetch: refetchCompras } = useHistorialCompras();

  const cargarDatos = () => {
    refetchProveedoresCatalogo();
    refetchCompras();
  };

  const isLoading = isLoadingProveedoresCatalogo || isLoadingCompras;

  const mensajeListaProveedores = useMemo(() => {
    if (isErrorProveedoresCatalogo) {
      const code =
        errorProveedoresCatalogo instanceof Error
          ? errorProveedoresCatalogo.message
          : undefined;
      return modalActionMessage(
        code,
        "No se pudo cargar el catálogo de proveedores. Revisa la conexión con Supabase.",
      );
    }
    if (proveedoresCatalogoFetched && proveedoresCatalogo.length === 0) {
      return (
        "En Supabase Table Editor ves todos los registros; en la app solo los que tu usuario puede leer. " +
        "Confirma en profiles que tu rol sea super, admin, inventario, proveedores, finanzas o ventas, " +
        "y que Vercel use el mismo proyecto Supabase (.env)."
      );
    }
    return null;
  }, [
    isErrorProveedoresCatalogo,
    errorProveedoresCatalogo,
    proveedoresCatalogoFetched,
    proveedoresCatalogo,
  ]);

  useEffect(() => {
    if (!isErrorProveedoresCatalogo) return;
    const code =
      errorProveedoresCatalogo instanceof Error ? errorProveedoresCatalogo.message : undefined;
    toast.error(modalActionMessage(code, "No se pudieron cargar los proveedores."));
  }, [isErrorProveedoresCatalogo, errorProveedoresCatalogo]);

  if (isLoading) {
    return (
      <div className="w-full flex-1 flex flex-col items-center justify-center p-10 min-h-[500px]">
        <div className="flex flex-col items-center justify-center gap-4">
          <div className="relative">
            <div className="absolute inset-0 bg-[#8DA78E] blur-xl opacity-20 rounded-full animate-pulse" />
            <Truck className="size-12 text-look-2-salvia-menta animate-bounce" />
          </div>
          <div className="flex flex-col items-center gap-2">
            <p className="text-slate-800 dark:text-slate-200 font-black text-xl uppercase tracking-widest">
              Cargando Módulo
            </p>
            <div className="flex items-center gap-1.5">
              <span className="size-1.5 rounded-full bg-[#8DA78E] animate-ping" style={{ animationDelay: "0ms" }} />
              <span className="size-1.5 rounded-full bg-[#8DA78E] animate-ping" style={{ animationDelay: "150ms" }} />
              <span className="size-1.5 rounded-full bg-[#8DA78E] animate-ping" style={{ animationDelay: "300ms" }} />
            </div>
            <p className="text-xs text-slate-500 font-bold uppercase tracking-widest">
              Preparando catálogo de proveedores...
            </p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className={modulePageShellFixedClass}>
      <div className="flex shrink-0 flex-col gap-3 px-1 md:flex-row md:items-center md:justify-between md:gap-4">
        <div className="flex min-w-0 items-center gap-3">
          <ModuleHeaderBackButton />
          <div className="min-w-0">
            <p className="text-etiqueta font-black uppercase tracking-[0.25em] text-look-2-salvia-menta dark:text-look-1-salvia-suave">
              Proveedores
            </p>
            <h1 className="truncate text-2xl font-bold uppercase leading-none tracking-tight text-slate-900 dark:text-white md:text-3xl">
              Gestión de proveedores
            </h1>
          </div>
        </div>

        <div className="flex w-full shrink-0 justify-end md:w-auto">
          <div
            className={cn(
              modulePillSwitchShellClass,
              "relative z-30 flex w-full max-w-full flex-nowrap md:w-fit",
            )}
            role="tablist"
            aria-label="Secciones de proveedores"
          >
            {PROVEEDORES_TABS.map((tab) => {
              const isActive = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={isActive}
                  onClick={() => setActiveTab(tab.id)}
                  className={cn(
                    modulePillSwitchBtnClass(isActive, { grow: false }),
                    "min-w-0 flex-1 text-center md:flex-none",
                  )}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      <div className="flex min-h-0 flex-1 flex-col">
        <div className="flex-1 min-h-0 h-full">
          {activeTab === "proveedores" && (
            <CatalogoProveedores
              proveedores={proveedoresCatalogo}
              mensajeListaVacia={mensajeListaProveedores}
              cargarDatos={cargarDatos}
              setIsCrearOpen={setIsCrearOpen}
            />
          )}

          {activeTab === "cuentas_por_pagar" && (
            <CuentasPorPagar compras={compras} cargarDatos={cargarDatos} />
          )}
        </div>
      </div>

      <CrearProveedor
        isOpen={isCrearOpen}
        onClose={() => setIsCrearOpen(false)}
        onSuccess={cargarDatos}
      />
    </div>
  );
}
