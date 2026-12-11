"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { parseCents } from "@/lib/money";

const METHODS = ["virement", "stripe", "especes", "autre"];

export async function createPayment(enrollmentId: string, formData: FormData) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    redirect("/login");
  }

  const back = (code: string) =>
    redirect(`/inscriptions/${enrollmentId}/paiement?erreur=${code}`);

  const { data: e } = await supabase
    .from("enrollments")
    .select("id, workspace_id, currency, status")
    .eq("id", enrollmentId)
    .maybeSingle();
  if (!e) {
    redirect("/formations");
  }
  if (e.status === "annule") {
    back("annule");
  }

  const gross = parseCents(String(formData.get("amount") ?? ""));
  const feeRaw = String(formData.get("fee") ?? "").trim();
  const fee = feeRaw === "" ? 0 : parseCents(feeRaw);
  const method = String(formData.get("method") ?? "");
  const paidAt = String(formData.get("paid_at") ?? "");
  const reference = String(formData.get("reference") ?? "").trim();

  if (
    gross === null ||
    gross <= 0 ||
    fee === null ||
    fee > gross ||
    !METHODS.includes(method) ||
    !paidAt
  ) {
    back("1");
  }

  const { data: inst } = await supabase
    .from("installment_status")
    .select("installment_id, due_date, remaining_cents, status")
    .eq("enrollment_id", enrollmentId)
    .order("due_date");
  const open = (inst ?? []).filter(
    (i) => i.status !== "annulee" && i.remaining_cents > 0
  );
  const totalRemaining = open.reduce((s, i) => s + i.remaining_cents, 0);
  if (gross! > totalRemaining) {
    back("depasse");
  }

  const { data: pay, error } = await supabase
    .from("payments")
    .insert({
      workspace_id: e.workspace_id,
      enrollment_id: enrollmentId,
      method,
      paid_at: paidAt,
      currency: e.currency,
      gross_cents: gross,
      fee_cents: fee,
      reference: reference || null,
    })
    .select("id")
    .single();
  if (error || !pay) {
    back("1");
  }

  let left = gross!;
  const allocations: {
    workspace_id: string;
    payment_id: string;
    installment_id: string;
    amount_cents: number;
    credited_cents: number;
  }[] = [];
  for (const i of open) {
    if (left <= 0) break;
    const part = Math.min(left, i.remaining_cents);
    allocations.push({
      workspace_id: e.workspace_id,
      payment_id: pay!.id,
      installment_id: i.installment_id,
      amount_cents: part,
      credited_cents: part,
    });
    left -= part;
  }

  const { error: allocError } = await supabase
    .from("payment_allocations")
    .insert(allocations);
  if (allocError) {
    await supabase.from("payments").delete().eq("id", pay!.id);
    back("1");
  }

  revalidatePath(`/inscriptions/${enrollmentId}`);
  redirect(`/inscriptions/${enrollmentId}`);
}
