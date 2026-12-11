import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";

// Admin-only: marks a paid gift order as delivered (or back to paid).
export async function POST(req: NextRequest) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return NextResponse.redirect(new URL("/login", req.url), 303);

  const { data: profile } = await supabase.from("profiles").select("is_admin").eq("id", user.id).single();
  if (!profile?.is_admin) return NextResponse.json({ error: "Not allowed" }, { status: 403 });

  const form = await req.formData();
  const id = String(form.get("id") || "");
  const undo = form.get("undo") === "1";
  const db = createAdminClient();
  if (id && db) {
    await db
      .from("gift_orders")
      .update({ status: undo ? "paid" : "delivered" })
      .eq("id", id)
      .eq("status", undo ? "delivered" : "paid");
  }
  return NextResponse.redirect(new URL("/admin#gifts", req.url), 303);
}
