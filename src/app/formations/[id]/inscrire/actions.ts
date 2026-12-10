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
  if (cents === null || !studentId) {
    redirect(`/formations/${trainingId}/inscrire?erreur=1`);
  }
  const status = String(formData.get("status") ?? "pre_inscrit");

  const { error } = await supabase.from("enrollments").insert({
    workspace_id: t.workspace_id,
    student_id: studentId,
    training_id: trainingId,
    agreed_price_cents: cents,
    currency: t.currency,
    status,
  });

  if (error) {
    redirect(
      `/formations/${trainingId}/inscrire?erreur=${error.code === "23505" ? "doublon" : "1"}`
    );
  }
  revalidatePath(`/formations/${trainingId}`);
  redirect(`/formations/${trainingId}`);
}
