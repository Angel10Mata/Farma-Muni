"use client";

// CONTEXTO MODO DEMO

import {
  createContext,
  useCallback,
  useContext,
  useSyncExternalStore,
  type ReactNode,
} from "react";
import { useQueryClient } from "@tanstack/react-query";
import { toast } from "react-toastify";

const STORAGE_KEY = "farmamuni-demo-mode";
const DEMO_EVENT = "farmamuni-demo-mode-change";

interface DemoModeContextValue {
  isDemoMode: boolean;
  hydrated: boolean;
  setDemoMode: (value: boolean) => void;
  toggleDemoMode: () => void;
}

const DemoModeContext = createContext<DemoModeContextValue>({
  isDemoMode: false,
  hydrated: false,
  setDemoMode: () => {},
  toggleDemoMode: () => {},
});

function subscribeDemoMode(callback: () => void) {
  window.addEventListener("storage", callback);
  window.addEventListener(DEMO_EVENT, callback);
  return () => {
    window.removeEventListener("storage", callback);
    window.removeEventListener(DEMO_EVENT, callback);
  };
}

function getDemoModeSnapshot(): boolean {
  return localStorage.getItem(STORAGE_KEY) === "true";
}

// PROVIDER

export function DemoModeProvider({ children }: { children: ReactNode }) {
  const queryClient = useQueryClient();
  const hydrated = useSyncExternalStore(
    () => () => {},
    () => true,
    () => false,
  );
  const isDemoMode = useSyncExternalStore(
    subscribeDemoMode,
    getDemoModeSnapshot,
    () => false,
  );

  const setDemoMode = useCallback(
    (value: boolean) => {
      localStorage.setItem(STORAGE_KEY, String(value));
      window.dispatchEvent(new Event(DEMO_EVENT));
      queryClient.clear();
      toast.info(
        value
          ? "Modo simulación activado — datos de ejemplo."
          : "Modo simulación desactivado — datos reales.",
      );
    },
    [queryClient],
  );

  const toggleDemoMode = useCallback(() => {
    setDemoMode(!isDemoMode);
  }, [isDemoMode, setDemoMode]);

  return (
    <DemoModeContext.Provider
      value={{
        isDemoMode: hydrated ? isDemoMode : false,
        hydrated,
        setDemoMode,
        toggleDemoMode,
      }}
    >
      {children}
    </DemoModeContext.Provider>
  );
}

// HOOK

export function useDemoMode() {
  return useContext(DemoModeContext);
}
