import { APP_BASE_PATH } from "@/lib/app-config";

// TIPOS

export interface AppModuleConfig {
  id: string;
  title: string;
  subtitle: string;
  desc: string;
  href: string;
  allowedRoles?: string[];
  requiresAdmin?: boolean;
  bento: string;
  size: "hero" | "tall" | "wide" | "compact";
  tag: string;
  principal?: boolean;
  features: string[];
  cardBg: string;
  cardBorder: string;
}

// MÓDULOS DE LA FARMACIA

export const APP_MODULES: AppModuleConfig[] = [
  {
    id: "ventas",
    title: "Ventas",
    subtitle: "Punto de Venta",
    desc: "Punto de venta, corte de caja diario, recibos e ingresos.",
    href: `${APP_BASE_PATH}/ventas`,
    allowedRoles: ["super", "admin", "ventas", "user"],
    bento: "col-span-1",
    size: "hero",
    tag: "Operación · Caja",
    principal: true,
    features: [
      "Punto de venta ágil",
      "Corte de caja diario",
      "Recibos e ingresos",
    ],
    cardBg: "bg-white hover:bg-zinc-50 dark:bg-zinc-900 dark:hover:bg-zinc-900/95",
    cardBorder: "border-zinc-200 dark:border-zinc-800",
  },
  {
    id: "inventario",
    title: "Inventario",
    subtitle: "Existencias y Lotes",
    desc: "Control de existencias de medicamentos, lotes, vencimientos y categorías.",
    href: `${APP_BASE_PATH}/inventario`,
    allowedRoles: ["super", "admin", "inventario"],
    bento: "col-span-1",
    size: "hero",
    tag: "Operación · Stock",
    principal: true,
    features: [
      "Existencias de medicamentos",
      "Control de lotes y vencimientos",
      "Categorías y stock mínimo",
    ],
    cardBg: "bg-white hover:bg-zinc-50 dark:bg-zinc-900 dark:hover:bg-zinc-900/95",
    cardBorder: "border-zinc-200 dark:border-zinc-800",
  },
  {
    id: "clientes",
    title: "Clientes",
    subtitle: "Directorio",
    desc: "Directorio de clientes, historial de compras, saldos y fichas de contacto.",
    href: `${APP_BASE_PATH}/clientes`,
    allowedRoles: ["super", "admin", "clientes", "ventas"],
    bento: "col-span-1",
    size: "compact",
    tag: "Directorio · Historial",
    features: [
      "Directorio de clientes",
      "Historial de compras",
      "Saldos y fichas de contacto",
    ],
    cardBg: "bg-white hover:bg-zinc-50 dark:bg-zinc-900 dark:hover:bg-zinc-900/95",
    cardBorder: "border-zinc-200 dark:border-zinc-800",
  },
  {
    id: "compras",
    title: "Compras",
    subtitle: "Gestión de Compra",
    desc: "Registro de compras, facturas de entrada e historial de pedidos.",
    href: `${APP_BASE_PATH}/compras`,
    allowedRoles: ["super", "admin", "proveedores"],
    bento: "col-span-1",
    size: "compact",
    tag: "Registrar · Historial",
    features: [
      "Ingreso de facturas",
      "Actualización de lotes",
      "Historial de compras",
    ],
    cardBg: "bg-white hover:bg-zinc-50 dark:bg-zinc-900 dark:hover:bg-zinc-900/95",
    cardBorder: "border-zinc-200 dark:border-zinc-800",
  },
  {
    id: "proveedores",
    title: "Proveedores",
    subtitle: "Catálogo y Pagos",
    desc: "Catálogo de proveedores autorizados y cuentas por pagar.",
    href: `${APP_BASE_PATH}/proveedores`,
    allowedRoles: ["super", "admin", "proveedores"],
    bento: "col-span-1",
    size: "compact",
    tag: "Catálogo · Por pagar",
    features: [
      "Proveedores autorizados",
      "Cuentas por pagar",
      "Control de vencimientos",
    ],
    cardBg: "bg-white hover:bg-zinc-50 dark:bg-zinc-900 dark:hover:bg-zinc-900/95",
    cardBorder: "border-zinc-200 dark:border-zinc-800",
  },
  {
    id: "finanzas",
    title: "Finanzas",
    subtitle: "Ingresos y Egresos",
    desc: "Ingresos, egresos, control de gastos fijos y pagos de clientes.",
    href: `${APP_BASE_PATH}/finanzas`,
    allowedRoles: ["super", "admin"],
    bento: "col-span-1",
    size: "compact",
    tag: "Ingresos · Egresos",
    features: [
      "Control de ingresos y egresos",
      "Gastos fijos operativos",
      "Reportes financieros",
    ],
    cardBg: "bg-white hover:bg-zinc-50 dark:bg-zinc-900 dark:hover:bg-zinc-900/95",
    cardBorder: "border-zinc-200 dark:border-zinc-800",
  },
  {
    id: "creditos",
    title: "Créditos",
    subtitle: "Cuentas por Cobrar",
    desc: "Gestión de créditos, estados de cuenta y registros de abonos.",
    href: `${APP_BASE_PATH}/creditos`,
    allowedRoles: ["super", "admin", "ventas", "finanzas"],
    bento: "col-span-1",
    size: "compact",
    tag: "Cuentas por cobrar",
    features: [
      "Gestión de créditos",
      "Estados de cuenta",
      "Registro de abonos",
    ],
    cardBg: "bg-white hover:bg-zinc-50 dark:bg-zinc-900 dark:hover:bg-zinc-900/95",
    cardBorder: "border-zinc-200 dark:border-zinc-800",
  },
];

// ENTRADAS MENÚ ADMIN

export const ADMIN_MENU_ITEMS = [
  {
    id: "dispositivos",
    href: `${APP_BASE_PATH}/admin/dispositivos`,
    title: "Dispositivos",
    desc: "Autorizar o rechazar solicitudes de acceso por dispositivo.",
    superOnly: true,
  },
  {
    id: "usuarios",
    href: `${APP_BASE_PATH}/admin/usuarios`,
    title: "Usuarios",
    desc: "Gestionar cuentas de usuario, roles y permisos.",
    superOnly: false,
  },
  {
    id: "configuraciones",
    href: `${APP_BASE_PATH}/admin/configuraciones`,
    title: "Configuraciones",
    desc: "Ajustes generales del sistema y seguridad.",
    superOnly: true,
  },
] as const;

export function adminMenuItemsForRole(role: string) {
  const isSuper = role === "super";
  return ADMIN_MENU_ITEMS.filter((item) => isSuper || !item.superOnly);
}
