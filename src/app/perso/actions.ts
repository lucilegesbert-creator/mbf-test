"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { getCurrentProject } from "@/lib/project";
import { parseCents } from "@/lib/money";

export async function createPersonalExpense(formData: FormData) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    redirect("/login");
  }
  const { current, isOwner } = await getCurrentProject();
  if (!isOwner || !current) {
    redirect("/perso");
  }

  const amount = parseCents(String(formData.get("amount") ?? ""));
  const categoryId = String(formData.get("category_id") ?? "");
  const currency = String(formData.get("currency") ?? "EUR").toUpperCase();
  const date = String(formData.get("spent_on") ?? "");
  const notes = String(formData.get("notes") ?? "").trim();
  if (
    amount === null ||
    amount <= 0 ||
    !categoryId ||
    !/^\d{4}-\d{2}-\d{2}$/.test(date)
  ) {
    redirect("/perso/depenses/nouvelle?erreur=1");
  }

  const { error } = await supabase.from("personal_expenses").insert({
    workspace_id: current.workspace_id,
    category_id: categoryId,
    spent_on: date,
    currency,
    amount_cents: amount,
    notes: notes || null,
  });
  if (error) {
    redirect("/perso/depenses/nouvelle?erreur=1");
  }
  revalidatePath("/perso");
  revalidatePath("/perso/depenses");
  redirect("/perso/depenses");
}

export async function deletePersonalExpense(id: string) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    redirect("/login");
  }
  await supabase.from("personal_expenses").delete().eq("id", id);
  revalidatePath("/perso");
  revalidatePath("/perso/depenses");
  redirect("/perso/depenses");
}
