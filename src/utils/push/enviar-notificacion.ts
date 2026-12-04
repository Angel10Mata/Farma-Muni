import webpush from "web-push";
import { createAdminClient } from "@/utils/supabase/admin";

export interface DestinatariosNotificacion {
  userIds?: string[];
  roles?: string[];
  excluirUserId?: string;
}

export interface PayloadNotificacion {
  title: string;
  body: string;
  url?: string;
}

export async function enviarNotificacion(
  destinatarios: DestinatariosNotificacion,
  payload: PayloadNotificacion,
): Promise<void> {
  if (typeof window !== "undefined") {
    throw new Error("enviarNotificacion solo puede ejecutarse en el servidor.");
  }

  try {
    const publicVapidKey = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY?.trim() ?? "";
    const privateVapidKey = process.env.VAPID_PRIVATE_KEY?.trim() ?? "";
    const vapidSubject = process.env.VAPID_SUBJECT?.trim() ?? "";
    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim() ?? "";
    const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY?.trim() ?? "";

    if (!vapidSubject || !publicVapidKey || !privateVapidKey) {
      console.warn(
        "Faltan variables VAPID (VAPID_SUBJECT, NEXT_PUBLIC_VAPID_PUBLIC_KEY o VAPID_PRIVATE_KEY). Saltando envío push.",
      );
      return;
    }

    if (!supabaseUrl || !serviceRoleKey) {
      console.warn(
        "Faltan variables de Supabase Admin (NEXT_PUBLIC_SUPABASE_URL o SUPABASE_SERVICE_ROLE_KEY). Saltando envío push.",
      );
      return;
    }

    webpush.setVapidDetails(vapidSubject, publicVapidKey, privateVapidKey);

    const admin = createAdminClient();
    const targetIds = new Set<string>(
      (destinatarios.userIds ?? []).filter((id): id is string => Boolean(id)),
    );

    const roles = (destinatarios.roles ?? []).filter((r): r is string => Boolean(r));
    if (roles.length > 0) {
      const { data: profiles, error: profilesError } = await admin
        .from("profiles")
        .select("id")
        .in("rol", roles);

      if (profilesError) {
        console.error("Error resolviendo roles para notificación push:", profilesError);
      } else if (profiles) {
        for (const p of profiles) {
          if (p.id) targetIds.add(p.id);
        }
      }
    }

    if (destinatarios.excluirUserId) {
      targetIds.delete(destinatarios.excluirUserId);
    }

    const userIds = Array.from(targetIds);
    if (userIds.length === 0) {
      return;
    }

    const { data: subscriptions, error: subsError } = await admin
      .from("push_subscriptions")
      .select("endpoint, p256dh, auth")
      .in("user_id", userIds);

    if (subsError) {
      console.error("Error leyendo suscripciones push:", subsError);
      return;
    }

    if (!subscriptions || subscriptions.length === 0) {
      return;
    }

    const pushPayload = JSON.stringify({
      title: payload.title,
      body: payload.body,
      url: payload.url || "/farmamuni",
      icon: "/icon-192x192.png",
      badge: "/badge-72x72.png",
    });

    await Promise.allSettled(
      subscriptions.map(async (sub) => {
        try {
          await webpush.sendNotification(
            {
              endpoint: sub.endpoint,
              keys: {
                p256dh: sub.p256dh,
                auth: sub.auth,
              },
            },
            pushPayload,
          );
        } catch (err: unknown) {
          const statusCode = (err as { statusCode?: number })?.statusCode;
          if (statusCode === 404 || statusCode === 410) {
            await admin
              .from("push_subscriptions")
              .delete()
              .eq("endpoint", sub.endpoint);
          } else {
            console.error("Error enviando push a dispositivo:", err);
          }
        }
      }),
    );
  } catch (err) {
    console.error("Error general en enviarNotificacion:", err);
  }
}
