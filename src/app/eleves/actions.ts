"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";

export async function createStudent(formData: FormData) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    redirect("/login");
  }

  const { data: ws } = await supabase
    .from("workspaces")
    .select("id")
    .limit(1)
    .maybeSingle();
  if (!ws) {
    redirect("/eleves/nouveau?erreur=1");
  }

  const text = (key: string) => {
    const v = String(formData.get(key) ?? "").trim();
    return v === "" ? null : v;
  };

  const { data, error } = await supabase
    .from("students")
    .insert({
      workspace_id: ws.id,
      first_name: String(formData.get("first_name") ?? "").trim(),
      last_name: String(formData.get("last_name") ?? "").trim(),
      email: text("email"),
      phone: text("phone"),
      notes: text("notes"),
    })
    .select("id")
    .single();

  if (error || !data) {
    redirect("/eleves/nouveau?erreur=1");
  }
  revalidatePath("/eleves");
  redirect(`/eleves/${data.id}`);
}
