"use client";

import { useState, useEffect } from "react";
import { motion } from "framer-motion";
import { CheckCircle2 } from "lucide-react";
import { useRouter } from "next/navigation";
import { cn } from "@/lib/utils";
import { useDemoMode } from "@/components/(base)/providers/DemoModeProvider";
import { useUserContext } from "@/components/(base)/providers/UserProvider";
import { DEMO_LOW_STOCK_COUNT } from "@/lib/demo/fixtures";
import { createClient } from "@/utils/supabase/client";
import { MorphIconBox } from "@/components/ui/morph-hover-icon";
import { APP_MODULES, type AppModuleConfig } from "@/lib/app-modules";
import { moduleIconColors, moduleMorphIcons, navMorphIcons } from "@/lib/morph-icons";
import { dashboardInnerClass, dashboardOuterClass } from "@/lib/module-layout";

// SUBCOMPONENTES

function DashboardHeader({
  centered = false,
  title = "Administración",
  subtitle,
}: {
  centered?: boolean;
  title?: string;
  subtitle?: string;
}) {
  return (
    <div
      className={cn(
        "mb-2 md:mb-4 w-full px-1",
        centered ? "text-center max-w-xl mx-auto" : "text-left",
      )}
    >
      <h1
        className={cn(
          "font-bold uppercase tracking-tight text-texto-principal leading-[0.95]",
          centered ? "text-2xl md:text-4xl" : "text-3xl md:text-5xl",
        )}
      >
        {title}
      </h1>
      {subtitle ? (
        <p className="mt-2 md:mt-3 text-sm text-texto-tenue font-medium leading-snug">
          {subtitle}
        </p>
      ) : null}
    </div>
  );
}

function DashboardBackdrop() {
  return (
    <div className="pointer-events-none absolute inset-0 overflow-hidden bg-zinc-100 dark:bg-zinc-950" aria-hidden>
      <div className="absolute inset-0 bg-[linear-gradient(to_bottom,rgba(255,255,255,0.6),transparent_40%)] dark:bg-[linear-gradient(to_bottom,rgba(39,39,42,0.5),transparent_45%)]" />
      <div className="absolute inset-0 opacity-40 dark:opacity-25 [background-image:linear-gradient(rgba(161,161,170,0.15)_1px,transparent_1px),linear-gradient(90deg,rgba(161,161,170,0.15)_1px,transparent_1px)] dark:[background-image:linear-gradient(rgba(82,82,91,0.35)_1px,transparent_1px),linear-gradient(90deg,rgba(82,82,91,0.35)_1px,transparent_1px)] [background-size:40px_40px]" />
    </div>
  );
}

function ModuleMorphIcon({
  moduleId,
  size,
  hovered,
}: {
  moduleId: string;
  size: number;
  hovered?: boolean;
}) {
  const pair = moduleMorphIcons[moduleId] ?? navMorphIcons.fallback;
  const palette =
    moduleIconColors[moduleId] ?? {
      color: "#2E9BD0",
      boxClass:
        "bg-sky-50 dark:bg-sky-950/45 border-sky-200/90 dark:border-sky-800/55",
    };

  return (
    <MorphIconBox
      from={pair.from}
      to={pair.to}
      size={size}
      color={palette.color}
      strokeWidth={1.75}
      spring="snappy"
      hovered={hovered}
      boxClassName={palette.boxClass}
    />
  );
}

function DashboardModuleCard({
  mod,
  index,
  lowStockCount,
  onNavigate,
  featured = false,
}: {
  mod: AppModuleConfig;
  index: number;
  lowStockCount: number;
  onNavigate: (href: string) => void;
  bentoClass?: string;
  featured?: boolean;
}) {
  const [hovered, setHovered] = useState(false);

  const isPrincipal = featured || mod.principal;
  const iconSize = isPrincipal ? 52 : 44;

  const palette = moduleIconColors[mod.id] ?? {
    color: "#2E9BD0",
    boxClass:
      "bg-sky-50 dark:bg-sky-950/45 border-sky-200/90 dark:border-sky-800/55",
    bannerClass: "bg-sky-600 dark:bg-sky-600",
    buttonClass: "bg-sky-600 hover:bg-sky-500 text-white",
    borderClass:
      "border-sky-300/70 dark:border-sky-500/40 hover:border-sky-400 dark:hover:border-sky-400/75",
  };

  return (
    <motion.div
      className="cursor-pointer w-full h-full relative group/card"
      id={`${mod.id}-card`}
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.25, delay: index * 0.04, ease: "easeOut" }}
    >
      <div
        role="button"
        tabIndex={0}
        onKeyDown={(e) => {
          if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            onNavigate(mod.href);
          }
        }}
        className={cn(
          "w-full h-full rounded-2xl overflow-hidden cursor-pointer flex flex-col",
          "border",
          palette.borderClass,
          "shadow-sm hover:shadow-md dark:shadow-none dark:hover:shadow-[0_10px_28px_rgba(0,0,0,0.45)]",
          "transition-[box-shadow,border-color,background-color,transform] duration-200 hover:-translate-y-0.5",
          mod.cardBg,
        )}
        onClick={() => onNavigate(mod.href)}
        onPointerEnter={() => setHovered(true)}
        onPointerLeave={() => setHovered(false)}
      >
        {/* Franja superior de categoría */}
        <div
          className={cn(
            "w-full px-4 py-2 text-center text-[11px] font-bold uppercase tracking-[0.2em] text-white shrink-0",
            palette.bannerClass,
          )}
        >
          {mod.tag}
        </div>

        {/* Contenido */}
        <div className="w-full flex-1 flex flex-col gap-4 p-5 md:p-6">
          {/* Icono + Título + Subtítulo */}
          <div className="flex items-center gap-4">
            <ModuleMorphIcon
              moduleId={mod.id}
              size={iconSize}
              hovered={hovered}
            />

            <div className="flex-1 min-w-0">
              <div className="flex items-center justify-between gap-2">
                <h3
                  className={cn(
                    "font-bold tracking-tight leading-tight text-zinc-900 dark:text-zinc-100 truncate",
                    isPrincipal ? "text-xl md:text-2xl" : "text-lg md:text-xl",
                  )}
                >
                  {mod.title}
                </h3>

                {mod.id === "inventario" && lowStockCount > 0 && (
                  <span
                    className="inline-flex items-center gap-1.5 rounded-full bg-red-500/15 px-2 py-0.5 text-[11px] font-semibold text-red-600 dark:text-red-400 shrink-0"
                    title={`¡${lowStockCount} productos en stock mínimo!`}
                  >
                    <span className="relative flex h-2 w-2">
                      <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-red-400 opacity-75" />
                      <span className="relative inline-flex rounded-full h-2 w-2 bg-red-500" />
                    </span>
                    {lowStockCount}
                  </span>
                )}
              </div>

              {mod.subtitle ? (
                <p className="text-sm font-medium text-texto-tenue leading-snug truncate mt-0.5">
                  {mod.subtitle}
                </p>
              ) : null}
            </div>
          </div>

          {/* Descripción */}
          <p className="text-xs sm:text-sm text-texto-tenue font-medium leading-relaxed line-clamp-2">
            {mod.desc}
          </p>

          {/* Botón CTA */}
          <div
            className={cn(
              "w-full rounded-xl py-2.5 px-4 text-sm font-semibold text-center transition-colors shadow-sm",
              palette.buttonClass,
            )}
          >
            Entrar a {mod.title}
          </div>

          {/* Lista de funciones */}
          {mod.features.length > 0 && (
            <ul className="mt-auto pt-1 flex flex-col gap-2">
              {mod.features.map((feat) => (
                <li
                  key={feat}
                  className="flex items-center gap-2.5 text-xs sm:text-sm text-zinc-700 dark:text-zinc-300"
                >
                  <CheckCircle2
                    className="size-4 shrink-0"
                    style={{ color: palette.color }}
                  />
                  <span className="truncate">{feat}</span>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </motion.div>
  );
}

// PANEL PRINCIPAL

export function VerDashboard() {
  const { effectiveRole } = useUserContext();
  const { isDemoMode } = useDemoMode();
  const [lowStockCount, setLowStockCount] = useState(0);
  const router = useRouter();

  useEffect(() => {
    if (isDemoMode) return;
    let cancelled = false;
    const fetchLowStock = async () => {
      const supabase = createClient();
      const { data, error } = await supabase
        .from("v_inv_genericos")
        .select("generico_id")
        .eq("activo", true)
        .eq("bajo_minimo", true);
      if (!cancelled && data) {
        setLowStockCount(data.length);
      } else if (error) {
        console.error("Error fetching low stock:", error);
      }
    };
    void fetchLowStock();
    return () => {
      cancelled = true;
    };
  }, [isDemoMode]);

  const effectiveLowStockCount = isDemoMode ? DEMO_LOW_STOCK_COUNT : lowStockCount;

  const isSuperOrAdmin = ["super", "admin"].includes(effectiveRole);
  const roleLoaded = effectiveRole !== "authenticated";

  const visibleModules = APP_MODULES.filter((mod) => {
    if (!roleLoaded) return true;
    if (mod.requiresAdmin && !isSuperOrAdmin) return false;
    if (mod.allowedRoles && !mod.allowedRoles.includes(effectiveRole))
      return false;
    return true;
  });

  const handleCardClick = (href: string) => {
    router.push(href);
  };

  const PRINCIPAL_IDS = ["ventas", "inventario"];
  const SECUNDARIOS_IDS = ["clientes", "compras", "proveedores", "finanzas", "creditos"];

  const modulosPrincipales = PRINCIPAL_IDS
    .map((id) => visibleModules.find((m) => m.id === id))
    .filter(Boolean) as AppModuleConfig[];

  const modulosSecundarios = SECUNDARIOS_IDS
    .map((id) => visibleModules.find((m) => m.id === id))
    .filter(Boolean) as AppModuleConfig[];

  const modulosFarmacia = [...modulosPrincipales, ...modulosSecundarios];

  const AreaLabel = ({ children }: { children: React.ReactNode }) => (
    <div className="flex items-center justify-center gap-3 w-full px-1 mb-4 md:mb-5">
      <div className="h-px flex-1 max-w-24 bg-zinc-200 dark:bg-zinc-800" />
      <span className="text-etiqueta font-bold uppercase tracking-[0.35em] text-texto-tenue shrink-0">
        {children}
      </span>
      <div className="h-px flex-1 max-w-24 bg-zinc-200 dark:bg-zinc-800" />
    </div>
  );

  const isStandardUserView =
    roleLoaded && effectiveRole === "user" && !isSuperOrAdmin;
  const centerSingleModule =
    roleLoaded && (isStandardUserView || modulosFarmacia.length === 1);

  const renderModuleCard = (
    mod: AppModuleConfig,
    index: number,
    featured = false,
  ) => (
    <DashboardModuleCard
      key={mod.id}
      mod={mod}
      index={index}
      lowStockCount={effectiveLowStockCount}
      onNavigate={handleCardClick}
      featured={featured}
    />
  );

  const renderBentoGrid = () => (
    <div className="w-full flex flex-col gap-6">
      {modulosPrincipales.length > 0 && (
        <div className="w-full rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white/80 dark:bg-zinc-900/50 p-4 md:p-6">
          <AreaLabel>Módulos principales</AreaLabel>
          <div className="grid w-full grid-cols-1 md:grid-cols-2 gap-4 md:gap-5">
            {modulosPrincipales.map((mod, index) => renderModuleCard(mod, index))}
          </div>
        </div>
      )}

      {modulosSecundarios.length > 0 && (
        <div className="w-full rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white/80 dark:bg-zinc-900/50 p-4 md:p-6">
          <AreaLabel>Gestión administrativa</AreaLabel>
          <div className="grid w-full grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 md:gap-5">
            {modulosSecundarios.map((mod, index) =>
              renderModuleCard(mod, index + modulosPrincipales.length),
            )}
          </div>
        </div>
      )}
    </div>
  );

  const renderSoloModule = () => {
    const mod = modulosFarmacia[0];
    if (!mod) return null;

    return (
      <div className="w-full max-w-md md:max-w-lg mx-auto flex flex-col items-center gap-5 md:gap-6">
        <DashboardHeader
          centered
          title="Inicio"
          subtitle="Tu acceso al sistema está listo. Entra al módulo para comenzar."
        />
        <div className="w-full rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white/90 dark:bg-zinc-900/80 shadow-sm dark:shadow-none p-1 md:p-1.5">
          {renderModuleCard(mod, 0, true)}
        </div>
      </div>
    );
  };

  return (
    <div className="relative w-full flex-1 min-h-[calc(100vh-4rem)] flex flex-col overflow-hidden">
      <DashboardBackdrop />

      <div className={dashboardOuterClass}>
        <div
          className={cn(
            dashboardInnerClass,
            centerSingleModule && "items-center",
          )}
        >
          {centerSingleModule ? (
            renderSoloModule()
          ) : (
            <>
              <DashboardHeader />
              {renderBentoGrid()}
            </>
          )}
        </div>
      </div>
    </div>
  );
}
