"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";

export async function createTraining(formData: FormData) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    redirect("/login");
  }

  const { data: act } = await supabase
    .from("activities")
    .select("id, workspace_id")
    .eq("slug", "ka-francophone")
    .single();
  if (!act) {
    redirect("/formations/nouvelle?erreur=activite");
  }

  const text = (key: string) => {
    const v = String(formData.get(key) ?? "").trim();
    return v === "" ? null : v;
  };
  const capacity = text("capacity");

  const { data, error } = await supabase
    .from("trainings")
    .insert({
      workspace_id: act.workspace_id,
      activity_id: act.id,
      name: String(formData.get("name") ?? "").trim(),
      city: text("city"),
      country: text("country"),
      start_date: text("start_date"),
      end_date: text("end_date"),
      currency: String(formData.get("currency") ?? "EUR").toUpperCase(),
      capacity: capacity ? Number(capacity) : null,
      status: String(formData.get("status") ?? "brouillon"),
    })
    .select("id")
    .single();

  if (error || !data) {
    redirect("/formations/nouvelle?erreur=1");
  }
  revalidatePath("/formations");
  redirect(`/formations/${data.id}`);
}
