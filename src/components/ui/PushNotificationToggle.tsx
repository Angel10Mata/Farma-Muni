"use client";

import { useState, useEffect } from "react";
import { createClient } from "@/utils/supabase/client";
import { urlBase64ToUint8Array } from "@/utils/vapid";
import { Bell, BellOff, Loader2, Check, Ban } from "lucide-react";
import { useUser } from "@/components/(base)/providers/UserProvider";
import { useTheme } from "next-themes";
import { toast } from "react-toastify";

type PushStatus = "subscribed" | "unsubscribed" | "denied" | "unavailable";

function isIosSinInstalar(): boolean {
  if (typeof window === "undefined") return false;
  const ua = window.navigator.userAgent;
  const isIos = /iPhone|iPad|iPod/i.test(ua);
  const isStandalone =
    window.matchMedia("(display-mode: standalone)").matches ||
    Boolean((window.navigator as Navigator & { standalone?: boolean }).standalone);
  return isIos && !isStandalone;
}

export function PushNotificationToggle() {
  const user = useUser();
  const userId = user?.id;
  const [status, setStatus] = useState<PushStatus>("unsubscribed");
  const [loading, setLoading] = useState(false);
  const [isInitializing, setIsInitializing] = useState(true);
  const { theme } = useTheme();
  const supabase = createClient();

  const isDark = theme === "dark";

  useEffect(() => {
    const checkStatus = async () => {
      if (
        typeof window === "undefined" ||
        !("serviceWorker" in navigator) ||
        !("PushManager" in window) ||
        !("Notification" in window)
      ) {
        setStatus("unavailable");
        setIsInitializing(false);
        return;
      }

      if (!userId) {
        setIsInitializing(false);
        return;
      }

      if (Notification.permission === "denied") {
        setStatus("denied");
        setIsInitializing(false);
        return;
      }

      try {
        const reg = await navigator.serviceWorker.getRegistration();
        if (reg) {
          const sub = await reg.pushManager.getSubscription();
          if (sub) {
            const { data } = await supabase
              .from("push_subscriptions")
              .select("id")
              .match({ user_id: userId, endpoint: sub.endpoint })
              .maybeSingle();

            if (data) {
              setStatus("subscribed");
            } else {
              await sub.unsubscribe();
              setStatus("unsubscribed");
            }
          } else {
            setStatus("unsubscribed");
          }
        } else {
          setStatus("unsubscribed");
        }
      } catch (e) {
        console.error("Error checking push status:", e);
        setStatus("unsubscribed");
      } finally {
        setIsInitializing(false);
      }
    };

    void checkStatus();
  }, [userId, supabase]);

  if (!userId) return null;

  if (isInitializing) {
    return (
      <div
        className="flex-shrink-0 flex items-center justify-center p-2"
        style={{ width: "42px", height: "42px", backgroundColor: "transparent" }}
      />
    );
  }

  const bellColor =
    status === "subscribed"
      ? isDark
        ? "#facc15"
        : "#eab308"
      : status === "denied"
        ? "#ef4444"
        : isDark
          ? "#737373"
          : "#9ca3af";

  const handleToggle = async () => {
    if (!userId) return;

    if (status === "unavailable") {
      if (isIosSinInstalar()) {
        toast.warn(
          "En iPhone debes instalar FarmaMuni en la pantalla de inicio (Compartir > Agregar a inicio) para activar notificaciones.",
          { autoClose: 6000 },
        );
      } else {
        toast.warn("Tu navegador no soporta notificaciones push.");
      }
      return;
    }

    if (status === "denied" || Notification.permission === "denied") {
      setStatus("denied");
      toast.warn(
        "Las notificaciones están bloqueadas. Habilítalas desde el ícono de candado o configuración del sitio en tu navegador.",
        { autoClose: 6000 },
      );
      return;
    }

    setLoading(true);
    try {
      if (status === "subscribed") {
        const registration = await navigator.serviceWorker.ready;
        const subscription = await registration.pushManager.getSubscription();
        if (subscription) {
          const res = await fetch("/api/push/subscribe", {
            method: "DELETE",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ endpoint: subscription.endpoint }),
          });

          if (!res.ok) {
            const payload = (await res.json().catch(() => ({}))) as { error?: string };
            throw new Error(payload.error || "No se pudo eliminar la suscripción.");
          }

          await subscription.unsubscribe();
        }
        setStatus("unsubscribed");
        toast.success("Notificaciones desactivadas.");
      } else {
        if (Notification.permission === "default") {
          const permission = await Notification.requestPermission();
          if (permission === "denied") {
            setStatus("denied");
            toast.warn(
              "Las notificaciones quedaron bloqueadas. Habilítalas en la configuración de tu navegador.",
              { autoClose: 6000 },
            );
            return;
          }
          if (permission !== "granted") {
            toast.warn("Debes permitir las notificaciones para poder recibirlas.");
            return;
          }
        }

        const reg = await navigator.serviceWorker.register("/sw.js", { scope: "/" });
        await reg.update();

        const registration = await navigator.serviceWorker.ready;
        const rawVapidKey = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY;
        if (!rawVapidKey) throw new Error("No se encontró la clave pública VAPID.");

        const vapidKey = rawVapidKey.replace(/^["']|["']$/g, "");

        const sub = await registration.pushManager.subscribe({
          userVisibleOnly: true,
          applicationServerKey: urlBase64ToUint8Array(vapidKey),
        });

        const subscriptionJson = sub.toJSON();

        const res = await fetch("/api/push/subscribe", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ subscription: subscriptionJson }),
        });

        if (!res.ok) {
          await sub.unsubscribe().catch(() => undefined);
          const payload = (await res.json().catch(() => ({}))) as { error?: string };
          throw new Error(payload.error || "No se pudo guardar la suscripción.");
        }

        setStatus("subscribed");
        toast.success("Notificaciones activadas.");
      }
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : "Fallo al actualizar notificaciones";
      console.error("Detalles del fallo en Push:", error);
      toast.error(message);
    } finally {
      setLoading(false);
    }
  };

  const title =
    status === "subscribed"
      ? "Desactivar notificaciones"
      : status === "denied"
        ? "Notificaciones bloqueadas en el navegador"
        : status === "unavailable"
          ? "Notificaciones no disponibles en este navegador"
          : "Activar notificaciones";

  return (
    <button
      onClick={handleToggle}
      disabled={loading}
      className="flex items-center justify-center cursor-pointer transition-all duration-200 active:scale-95 rounded-xl"
      style={{
        width: "42px",
        height: "42px",
        backgroundColor: "transparent",
        opacity: status === "unavailable" ? 0.45 : 1,
      }}
      title={title}
      aria-label={title}
    >
      {loading ? (
        <Loader2 className="animate-spin" style={{ width: "22px", height: "22px", color: "#2563EB" }} />
      ) : status === "subscribed" ? (
        <div style={{ position: "relative", display: "flex" }}>
          <Bell strokeWidth={2} style={{ width: "26px", height: "26px", color: bellColor, fill: bellColor }} />
          <div
            style={{
              position: "absolute",
              top: "-5px",
              right: "-5px",
              width: "12px",
              height: "12px",
              backgroundColor: "#22c55e",
              border: isDark ? "2px solid #000000" : "2px solid #ffffff",
              borderRadius: "9999px",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            <Check strokeWidth={4} style={{ width: "7px", height: "7px", color: "#ffffff" }} />
          </div>
        </div>
      ) : status === "denied" ? (
        <div style={{ position: "relative", display: "flex" }}>
          <BellOff strokeWidth={2} style={{ width: "26px", height: "26px", color: bellColor }} />
          <div
            style={{
              position: "absolute",
              top: "-5px",
              right: "-5px",
              width: "12px",
              height: "12px",
              backgroundColor: "#ef4444",
              border: isDark ? "2px solid #000000" : "2px solid #ffffff",
              borderRadius: "9999px",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            <Ban strokeWidth={3} style={{ width: "7px", height: "7px", color: "#ffffff" }} />
          </div>
        </div>
      ) : (
        <BellOff strokeWidth={2} style={{ width: "26px", height: "26px", color: bellColor }} />
      )}
    </button>
  );
}
