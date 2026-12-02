import { NextResponse } from "next/server";
import { isAdminRole } from "@/lib/user-role";
import { requireApiSession } from "@/lib/api-session";
import { createAdminClient } from "@/utils/supabase/admin";
import { enviarNotificacion } from "@/utils/push/enviar-notificacion";

export async function POST(req: Request) {
  if (process.env.APP_ENV !== "production") {
    return NextResponse.json(
      { error: "Push notifications are disabled in non-production environments." },
      { status: 503 },
    );
  }

  const session = await requireApiSession();
  if (!session.ok) {
    return session.response;
  }

  try {
    const body = (await req.json()) as {
      title?: string;
      body?: string;
      url?: string;
      userId?: string;
      broadcast?: boolean;
    };

    const { title, body: messageBody, url, userId: bodyUserId, broadcast } = body;
    const { user, role } = session;
    const isAdmin = isAdminRole(role);

    if (broadcast && !isAdmin) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    if (bodyUserId && bodyUserId !== user.id && !isAdmin) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    let targetUserIds: string[] = [];
    if (broadcast && isAdmin) {
      const admin = createAdminClient();
      const { data: subs, error } = await admin
        .from("push_subscriptions")
        .select("user_id");
      if (error) {
        return NextResponse.json({ error: error.message }, { status: 500 });
      }
      targetUserIds = Array.from(
        new Set((subs ?? []).map((s) => s.user_id).filter((id): id is string => Boolean(id))),
      );
    } else {
      targetUserIds = [bodyUserId && isAdmin ? bodyUserId : user.id];
    }

    if (targetUserIds.length === 0) {
      return NextResponse.json({ message: "No subscriptions found" });
    }

    await enviarNotificacion(
      { userIds: targetUserIds },
      {
        title: title || "Nueva Notificación",
        body: messageBody || "Tienes un nuevo mensaje",
        url: url || "/farmamuni",
      },
    );

    return NextResponse.json({
      success: true,
      message: `Notifications processed for ${targetUserIds.length} user(s).`,
    });
  } catch (err: unknown) {
    console.error("Push Error: ", err);
    return NextResponse.json({ error: (err as Error).message }, { status: 500 });
  }
}
