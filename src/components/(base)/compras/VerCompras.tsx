"use client";

import { useMemo, useState } from "react";
import { ShoppingBag } from "lucide-react";
import { cn } from "@/lib/utils";
import {
  modulePillSwitchBtnClass,
  modulePillSwitchShellClass,
} from "@/components/ui/module-pill-switch";
import { modulePageShellFixedClass } from "@/lib/module-layout";
import { ModuleHeaderBackButton } from "@/components/(base)/layout/ModuleHeaderBackButton";
import { ComprasProvider, useCompras } from "@/components/(base)/proveedores/ComprasContext";
import { ComprasProductSection } from "@/components/(base)/proveedores/ComprasProductSection";
import { ComprasCartSidebar } from "@/components/(base)/proveedores/ComprasCartSidebar";
import { HistorialCompras } from "@/components/(base)/proveedores/HistorialCompras";
import { CrearProveedor } from "@/components/(base)/proveedores/forms/Crear";
import {
  useHistorialCompras,
  useProveedoresYProductos,
} from "@/components/(base)/proveedores/lib/hooks";

const COMPRAS_TABS = [
  { id: "ingresar_compra" as const, label: "Registrar" },
  { id: "historial" as const, label: "Historial" },
];

type ComprasTabId = (typeof COMPRAS_TABS)[number]["id"];

function VerComprasInner() {
  const [activeTab, setActiveTab] = useState<ComprasTabId>("ingresar_compra");
  const { isCrearOpen, setIsCrearOpen } = useCompras();

  const { data: dataPP, isLoading: isLoadingPP, refetch: refetchPP } = useProveedoresYProductos();
  const comerciales = dataPP?.comerciales || [];
  const proveedoresCompra = useMemo(
    () => (dataPP?.proveedores ?? []).filter((p) => p.activo !== false),
    [dataPP?.proveedores],
  );

  const { data: compras = [], isLoading: isLoadingCompras, refetch: refetchCompras } = useHistorialCompras();

  const cargarDatos = () => {
    refetchPP();
    refetchCompras();
  };

  const isLoading = isLoadingPP || isLoadingCompras;

  if (isLoading) {
    return (
      <div className="w-full flex-1 flex flex-col items-center justify-center p-10 min-h-[500px]">
        <div className="flex flex-col items-center justify-center gap-4">
          <div className="relative">
            <div className="absolute inset-0 bg-[#8DA78E] blur-xl opacity-20 rounded-full animate-pulse" />
            <ShoppingBag className="size-12 text-look-2-salvia-menta animate-bounce" />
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
              Preparando inventario y compras...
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
              Compras
            </p>
            <h1 className="truncate text-2xl font-bold uppercase leading-none tracking-tight text-slate-900 dark:text-white md:text-3xl">
              Gestión de compra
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
            aria-label="Secciones de compras"
          >
            {COMPRAS_TABS.map((tab) => {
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
          {activeTab === "ingresar_compra" && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start flex-1 min-h-0 h-full">
              <div className="lg:col-span-8 flex flex-col gap-4 h-full min-h-0 overflow-y-auto pb-2 pr-1">
                <ComprasProductSection comerciales={comerciales} proveedores={proveedoresCompra} />
              </div>
              <div className="lg:col-span-4 h-full flex flex-col gap-4">
                <ComprasCartSidebar cargarDatos={cargarDatos} />
              </div>
            </div>
          )}

          {activeTab === "historial" && <HistorialCompras compras={compras} />}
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

export default function VerCompras() {
  return (
    <ComprasProvider>
      <VerComprasInner />
    </ComprasProvider>
  );
}
