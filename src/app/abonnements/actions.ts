"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { getCurrentProject } from "@/lib/project";
import { parseCents } from "@/lib/money";

export async function createSubscription(formData: FormData) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    redirect("/login");
  }
  const { current } = await getCurrentProject();
  if (!current) {
    redirect("/abonnements/nouveau?erreur=1");
  }

  const vendor = String(formData.get("vendor") ?? "").trim();
  const amount = parseCents(String(formData.get("amount") ?? ""));
  const currency = String(formData.get("currency") ?? "EUR").toUpperCase();
  const period = String(formData.get("period") ?? "mensuel");
  const categoryId = String(formData.get("category_id") ?? "");
  const date = String(formData.get("next_date") ?? "");
  const notes = String(formData.get("notes") ?? "").trim();

  if (
    !vendor ||
    amount === null ||
    amount <= 0 ||
    !["mensuel", "annuel"].includes(period) ||
    !categoryId ||
    !/^\d{4}-\d{2}-\d{2}$/.test(date)
  ) {
    redirect("/abonnements/nouveau?erreur=1");
  }

  const { error } = await supabase.from("subscriptions").insert({
    workspace_id: current.workspace_id,
    activity_id: current.id,
    category_id: categoryId,
    vendor,
    amount_cents: amount,
    currency,
    period,
    anchor_day: Number(date.slice(8, 10)),
    next_date: date,
    notes: notes || null,
  });
  if (error) {
    redirect("/abonnements/nouveau?erreur=1");
  }

  await supabase.rpc("generate_subscription_expenses");
  revalidatePath("/abonnements");
  revalidatePath("/depenses");
  redirect("/abonnements");
}

export async function setSubscriptionActive(id: string, active: boolean) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    redirect("/login");
  }
  await supabase.from("subscriptions").update({ is_active: active }).eq("id", id);
  revalidatePath("/abonnements");
  redirect("/abonnements");
}
