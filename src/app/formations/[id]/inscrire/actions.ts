"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { parseCents } from "@/lib/money";

export async function createEnrollment(trainingId: string, formData: FormData) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    redirect("/login");
  }

  const { data: t } = await supabase
    .from("trainings")
    .select("workspace_id, currency")
    .eq("id", trainingId)
    .maybeSingle();
  if (!t) {
    redirect("/formations");
  }

  const cents = parseCents(String(formData.get("price") ?? ""));
  const studentId = String(formData.get("student_id") ?? "");
  const depositRaw = String(formData.get("deposit") ?? "").trim();
  const deposit = depositRaw === "" ? 0 : parseCents(depositRaw);
  const depositDate = String(formData.get("deposit_date") ?? "");
  if (
    cents === null ||
    !studentId ||
    deposit === null ||
    deposit >= cents ||
    (deposit > 0 && !depositDate)
  ) {
    redirect(`/formations/${trainingId}/inscrire?erreur=1`);
  }
  const status = String(formData.get("status") ?? "pre_inscrit");

  const { data, error } = await supabase
    .from("enrollments")
    .insert({
      workspace_id: t.workspace_id,
      student_id: studentId,
      training_id: trainingId,
      agreed_price_cents: cents,
      currency: t.currency,
      status,
    })
    .select("id")
    .single();

  if (error || !data) {
    redirect(
      `/formations/${trainingId}/inscrire?erreur=${error?.code === "23505" ? "doublon" : "1"}`
    );
  }

  if (deposit > 0) {
    const { error: e1 } = await supabase
      .from("installments")
      .update({ amount_cents: cents - deposit, label: "Solde" })
      .eq("enrollment_id", data.id);
    const { error: e2 } = await supabase.from("installments").insert({
      workspace_id: t.workspace_id,
      enrollment_id: data.id,
      label: "Acompte",
      due_date: depositDate,
      amount_cents: deposit,
    });
    if (e1 || e2) {
      redirect(`/inscriptions/${data.id}?erreur=1`);
    }
  }

  revalidatePath(`/formations/${trainingId}`);
  redirect(`/formations/${trainingId}`);
}
