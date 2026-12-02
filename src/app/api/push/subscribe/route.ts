import { NextResponse } from "next/server";
import { requireApiSession } from "@/lib/api-session";
import { createAdminClient } from "@/utils/supabase/admin";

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
    const { subscription } = (await req.json()) as {
      subscription?: {
        endpoint?: string;
        keys?: { p256dh?: string; auth?: string };
      };
    };

    const endpoint = subscription?.endpoint?.trim();
    const p256dh = subscription?.keys?.p256dh?.trim();
    const auth = subscription?.keys?.auth?.trim();

    if (!endpoint || !p256dh || !auth) {
      return NextResponse.json({ error: "Suscripción push incompleta." }, { status: 400 });
    }

    const { user } = session;
    const admin = createAdminClient();

    await admin
      .from("push_subscriptions")
      .delete()
      .eq("endpoint", endpoint)
      .neq("user_id", user.id);

    const { error } = await admin.from("push_subscriptions").upsert(
      {
        endpoint,
        p256dh,
        auth,
        user_id: user.id,
      },
      { onConflict: "endpoint" },
    );

    if (error) {
      console.error("Subscription Error: ", error);
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    return NextResponse.json({ success: true });
  } catch (error: unknown) {
    return NextResponse.json({ error: (error as Error).message }, { status: 500 });
  }
}

export async function DELETE(req: Request) {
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
    const { endpoint } = (await req.json()) as { endpoint?: string };
    const { supabase, user } = session;

    if (!endpoint) {
      return NextResponse.json({ error: "Missing endpoint" }, { status: 400 });
    }

    const { error } = await supabase
      .from("push_subscriptions")
      .delete()
      .eq("endpoint", endpoint)
      .eq("user_id", user.id);

    if (error) {
      console.error("Delete Subscription Error: ", error);
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    return NextResponse.json({ success: true });
  } catch (error: unknown) {
    return NextResponse.json({ error: (error as Error).message }, { status: 500 });
  }
}
