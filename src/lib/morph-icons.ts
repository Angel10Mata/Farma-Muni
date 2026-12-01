import type { IconNode } from "lucide";
import {
  ArrowLeft,
  ArrowUpRight,
  Box,
  ChevronRight,
  ChevronsRight,
  CircleDollarSign,
  CreditCard,
  ExternalLink,
  Fingerprint,
  FolderKanban,
  Home,
  House,
  LayoutGrid,
  LogIn,
  LogOut,
  Menu,
  Minimize2,
  Package,
  PackageCheck,
  PanelRightOpen,
  RefreshCw,
  RotateCw,
  Settings,
  ShieldAlert,
  ShoppingBag,
  ShoppingCart,
  SlidersHorizontal,
  Smartphone,
  TabletSmartphone,
  Truck,
  Undo2,
  User,
  UserRoundPlus,
  Users,
  Wallet,
  X,
} from "lucide";

// TIPOS

export type MorphIconPair = {
  from: IconNode;
  to: IconNode;
};

export type MorphIconColorSet = {
  color: string;
  boxClass: string;
};

export type ModuleCardColorSet = MorphIconColorSet & {
  bannerClass: string;
  buttonClass: string;
  borderClass: string;
};

// COLORES POR MÓDULO

export const moduleIconColors: Record<string, ModuleCardColorSet> = {
  ventas: {
    color: "#EC4899",
    boxClass:
      "bg-pink-50 dark:bg-pink-950/45 border-pink-200/90 dark:border-pink-800/55",
    bannerClass: "bg-pink-600 dark:bg-pink-600",
    buttonClass: "bg-pink-600 hover:bg-pink-500 text-white",
    borderClass:
      "border-pink-300/70 dark:border-pink-500/40 hover:border-pink-400 dark:hover:border-pink-400/75",
  },
  clientes: {
    color: "#2563EB",
    boxClass:
      "bg-blue-50 dark:bg-blue-950/45 border-blue-200/90 dark:border-blue-800/55",
    bannerClass: "bg-blue-600 dark:bg-blue-600",
    buttonClass: "bg-blue-600 hover:bg-blue-500 text-white",
    borderClass:
      "border-blue-300/70 dark:border-blue-500/40 hover:border-blue-400 dark:hover:border-blue-400/75",
  },
  compras: {
    color: "#EA580C",
    boxClass:
      "bg-orange-50 dark:bg-orange-950/45 border-orange-200/90 dark:border-orange-800/55",
    bannerClass: "bg-orange-600 dark:bg-orange-600",
    buttonClass: "bg-orange-600 hover:bg-orange-500 text-white",
    borderClass:
      "border-orange-300/70 dark:border-orange-500/40 hover:border-orange-400 dark:hover:border-orange-400/75",
  },
  proveedores: {
    color: "#D97706",
    boxClass:
      "bg-amber-50 dark:bg-amber-950/45 border-amber-200/90 dark:border-amber-800/55",
    bannerClass: "bg-amber-600 dark:bg-amber-600",
    buttonClass: "bg-amber-600 hover:bg-amber-500 text-white",
    borderClass:
      "border-amber-300/70 dark:border-amber-500/40 hover:border-amber-400 dark:hover:border-amber-400/75",
  },
  finanzas: {
    color: "#059669",
    boxClass:
      "bg-emerald-50 dark:bg-emerald-950/45 border-emerald-200/90 dark:border-emerald-800/55",
    bannerClass: "bg-emerald-600 dark:bg-emerald-600",
    buttonClass: "bg-emerald-600 hover:bg-emerald-500 text-white",
    borderClass:
      "border-emerald-300/70 dark:border-emerald-500/40 hover:border-emerald-400 dark:hover:border-emerald-400/75",
  },
  inventario: {
    color: "#0891B2",
    boxClass:
      "bg-cyan-50 dark:bg-cyan-950/45 border-cyan-200/90 dark:border-cyan-800/55",
    bannerClass: "bg-cyan-600 dark:bg-cyan-600",
    buttonClass: "bg-cyan-600 hover:bg-cyan-500 text-white",
    borderClass:
      "border-cyan-300/70 dark:border-cyan-500/40 hover:border-cyan-400 dark:hover:border-cyan-400/75",
  },
  creditos: {
    color: "#6366F1",
    boxClass:
      "bg-indigo-50 dark:bg-indigo-950/45 border-indigo-200/90 dark:border-indigo-800/55",
    bannerClass: "bg-indigo-600 dark:bg-indigo-600",
    buttonClass: "bg-indigo-600 hover:bg-indigo-500 text-white",
    borderClass:
      "border-indigo-300/70 dark:border-indigo-500/40 hover:border-indigo-400 dark:hover:border-indigo-400/75",
  },
};

// COLORES ADMIN

export const adminIconColors: Record<string, MorphIconColorSet> = {
  dispositivos: {
    color: "#F59E0B",
    boxClass:
      "bg-amber-50 dark:bg-amber-950/45 border-amber-200/90 dark:border-amber-700/55 shadow-sm",
  },
  usuarios: {
    color: "#A855F7",
    boxClass:
      "bg-purple-50 dark:bg-purple-950/45 border-purple-200/90 dark:border-purple-700/55 shadow-sm",
  },
  configuraciones: {
    color: "#2563EB",
    boxClass:
      "bg-blue-50 dark:bg-blue-950/45 border-blue-200/90 dark:border-blue-700/55 shadow-sm",
  },
};

// COLORES NAVEGACIÓN

export const navIconColors = {
  brand: "#1a6aa5",
  brandBright: "#2E9BD0",
  success: "#2E9E77",
  warning: "#C28A38",
  danger: "#CC5C5C",
} as const;

// ICONOS MORPH MÓDULOS

export const moduleMorphIcons: Record<string, MorphIconPair> = {
  inventario: { from: Package, to: Box },
  compras: { from: ShoppingBag, to: PackageCheck },
  proveedores: { from: Truck, to: PackageCheck },
  ventas: { from: ShoppingCart, to: ShoppingBag },
  clientes: { from: Users, to: UserRoundPlus },
  finanzas: { from: Wallet, to: CircleDollarSign },
  creditos: { from: CreditCard, to: Wallet },
};

// ICONOS MORPH ADMIN

export const adminMorphIcons: Record<string, MorphIconPair> = {
  dispositivos: { from: Smartphone, to: TabletSmartphone },
  usuarios: { from: Users, to: UserRoundPlus },
  configuraciones: { from: Settings, to: SlidersHorizontal },
};

// ICONOS MORPH NAVEGACIÓN

export const navMorphIcons = {
  arrowUpRight: { from: ArrowUpRight, to: ExternalLink },
  arrowLeft: { from: ArrowLeft, to: Undo2 },
  home: { from: Home, to: House },
  chevronRight: { from: ChevronRight, to: ChevronsRight },
  menu: { from: Menu, to: PanelRightOpen },
  close: { from: X, to: Minimize2 },
  refresh: { from: RefreshCw, to: RotateCw },
  fallback: { from: FolderKanban, to: LayoutGrid },
  settings: { from: Settings, to: SlidersHorizontal },
  user: { from: User, to: UserRoundPlus },
  fingerprint: { from: Fingerprint, to: ShieldAlert },
  logIn: { from: LogIn, to: ArrowUpRight },
  logOut: { from: LogOut, to: ArrowLeft },
} satisfies Record<string, MorphIconPair>;
