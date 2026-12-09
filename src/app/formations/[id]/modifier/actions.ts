"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";

export async function updateTraining(id: string, formData: FormData) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    redirect("/login");
  }

  const text = (key: string) => {
    const v = String(formData.get(key) ?? "").trim();
    return v === "" ? null : v;
  };
  const capacity = text("capacity");

  const { error } = await supabase
    .from("trainings")
    .update({
      name: String(formData.get("name") ?? "").trim(),
      city: text("city"),
      country: text("country"),
      start_date: text("start_date"),
      end_date: text("end_date"),
      currency: String(formData.get("currency") ?? "EUR").toUpperCase(),
      capacity: capacity ? Number(capacity) : null,
      status: String(formData.get("status") ?? "brouillon"),
    })
    .eq("id", id);

  if (error) {
    redirect(`/formations/${id}/modifier?erreur=1`);
  }
  revalidatePath("/formations");
  revalidatePath(`/formations/${id}`);
  redirect(`/formations/${id}`);
}
