"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { parseCents } from "@/lib/money";

async function context(enrollmentId: string) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    redirect("/login");
  }
  const { data: e } = await supabase
    .from("enrollments")
    .select("id, workspace_id, agreed_price_cents, status")
    .eq("id", enrollmentId)
    .maybeSingle();
  if (!e) {
    redirect("/formations");
  }
  return { supabase, e };
}

function addMonths(iso: string, months: number) {
  const [y, m, d] = iso.split("-").map(Number);
  const first = new Date(Date.UTC(y, m - 1 + months, 1));
  const lastDay = new Date(
    Date.UTC(first.getUTCFullYear(), first.getUTCMonth() + 1, 0)
  ).getUTCDate();
  first.setUTCDate(Math.min(d, lastDay));
  return first.toISOString().slice(0, 10);
}

export async function addInstallment(enrollmentId: string, formData: FormData) {
  const { supabase, e } = await context(enrollmentId);
  const cents = parseCents(String(formData.get("amount") ?? ""));
  const due = String(formData.get("due_date") ?? "");
  const label = String(formData.get("label") ?? "").trim();
  if (e.status === "annule" || cents === null || cents <= 0 || !due) {
    redirect(`/inscriptions/${enrollmentId}?erreur=1`);
  }
  const { error } = await supabase.from("installments").insert({
    workspace_id: e.workspace_id,
    enrollment_id: enrollmentId,
    label: label || null,
    due_date: due,
    amount_cents: cents,
  });
  if (error) {
    redirect(`/inscriptions/${enrollmentId}?erreur=1`);
  }
  revalidatePath(`/inscriptions/${enrollmentId}`);
  redirect(`/inscriptions/${enrollmentId}`);
}

export async function deleteInstallment(
  enrollmentId: string,
  installmentId: string
) {
  const { supabase } = await context(enrollmentId);
  const { error } = await supabase
    .from("installments")
    .delete()
    .eq("id", installmentId)
    .eq("enrollment_id", enrollmentId);
  if (error) {
    redirect(`/inscriptions/${enrollmentId}?erreur=2`);
  }
  revalidatePath(`/inscriptions/${enrollmentId}`);
  redirect(`/inscriptions/${enrollmentId}`);
}

export async function splitInstallments(
  enrollmentId: string,
  formData: FormData
) {
  const { supabase, e } = await context(enrollmentId);
  const n = Number(formData.get("count"));
  const first = String(formData.get("first_date") ?? "");
  const step = Number(formData.get("months")) || 1;
  if (e.status === "annule" || !Number.isInteger(n) || n < 1 || n > 24 || !first) {
    redirect(`/inscriptions/${enrollmentId}?erreur=1`);
  }

  const { data: inst } = await supabase
    .from("installment_status")
    .select("installment_id, label, amount_cents, paid_cents, status")
    .eq("enrollment_id", enrollmentId);
  const rows = (inst ?? []).filter((r) => r.status !== "annulee");
  const isKept = (r: { label: string | null; paid_cents: number }) =>
    r.paid_cents > 0 || r.label === "Acompte";
  const kept = rows.filter(isKept);
  const toDelete = rows.filter((r) => !isKept(r));
  const keptTotal = kept.reduce((sum, r) => sum + r.amount_cents, 0);
  const remaining = e.agreed_price_cents - keptTotal;
  const base = Math.floor(remaining / n);
  if (remaining <= 0 || base < 1) {
    redirect(`/inscriptions/${enrollmentId}?erreur=3`);
  }

  const newRows = Array.from({ length: n }, (_, i) => ({
    workspace_id: e.workspace_id,
    enrollment_id: enrollmentId,
    label: `Échéance ${i + 1}/${n}`,
    due_date: addMonths(first, i * step),
    amount_cents: i === n - 1 ? remaining - base * (n - 1) : base,
  }));
  const { error } = await supabase.from("installments").insert(newRows);
  if (error) {
    redirect(`/inscriptions/${enrollmentId}?erreur=1`);
  }

  if (toDelete.length > 0) {
    await supabase
      .from("installments")
      .delete()
      .in(
        "id",
        toDelete.map((r) => r.installment_id)
      );
  }
  revalidatePath(`/inscriptions/${enrollmentId}`);
  redirect(`/inscriptions/${enrollmentId}`);
}
