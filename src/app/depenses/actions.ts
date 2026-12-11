"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { parseCents } from "@/lib/money";

export async function createExpense(formData: FormData) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    redirect("/login");
  }

  const amount = parseCents(String(formData.get("amount") ?? ""));
  const categoryId = String(formData.get("category_id") ?? "");
  const trainingId = String(formData.get("training_id") ?? "");
  const currency = String(formData.get("currency") ?? "EUR").toUpperCase();
  const incurred = String(formData.get("incurred_on") ?? "");
  const state = String(formData.get("state") ?? "payee");
  const paidDate = String(formData.get("paid_at") ?? "");
  const dueDate = String(formData.get("due_date") ?? "");
  const vendor = String(formData.get("vendor") ?? "").trim();
  const notes = String(formData.get("notes") ?? "").trim();

  if (amount === null || amount <= 0 || !categoryId || !incurred) {
    redirect("/depenses/nouvelle?erreur=1");
  }

  let activityId: string | null = null;
  let workspaceId: string | null = null;
  if (trainingId) {
    const { data: t } = await supabase
      .from("trainings")
      .select("activity_id, workspace_id")
      .eq("id", trainingId)
      .maybeSingle();
    activityId = t?.activity_id ?? null;
    workspaceId = t?.workspace_id ?? null;
  } else {
    const { data: a } = await supabase
      .from("activities")
      .select("id, workspace_id")
      .eq("slug", "ka-francophone")
      .maybeSingle();
    activityId = a?.id ?? null;
    workspaceId = a?.workspace_id ?? null;
  }
  if (!activityId || !workspaceId) {
    redirect("/depenses/nouvelle?erreur=1");
  }

  const { error } = await supabase.from("expenses").insert({
    workspace_id: workspaceId,
    activity_id: activityId,
    training_id: trainingId || null,
    category_id: categoryId,
    incurred_on: incurred,
    due_date: state === "payee" ? null : dueDate || null,
    paid_at: state === "payee" ? paidDate || incurred : null,
    currency,
    amount_cents: amount,
    vendor: vendor || null,
    notes: notes || null,
  });
  if (error) {
    redirect("/depenses/nouvelle?erreur=1");
  }

  revalidatePath("/depenses");
  redirect("/depenses");
}

export async function markExpensePaid(expenseId: string) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    redirect("/login");
  }
  const today = new Date().toISOString().slice(0, 10);
  await supabase.from("expenses").update({ paid_at: today }).eq("id", expenseId);
  revalidatePath("/depenses");
  redirect("/depenses");
}

export async function deleteExpense(expenseId: string) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    redirect("/login");
  }
  await supabase.from("expenses").delete().eq("id", expenseId);
  revalidatePath("/depenses");
  redirect("/depenses");
}
