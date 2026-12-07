"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";

export async function signIn(formData: FormData) {
  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithPassword({
    email: String(formData.get("email")),
    password: String(formData.get("password")),
  });
  if (error) {
    redirect("/login?error=1");
  }
  redirect("/");
}

export async function addNote(formData: FormData) {
  const supabase = await createClient();
  const { error } = await supabase
    .from("ping_test")
    .insert({ note: String(formData.get("note")) });
  if (error) {
    throw new Error(error.message);
  }
  revalidatePath("/");
}

export async function signOut() {
  const supabase = await createClient();
  await supabase.auth.signOut();
  redirect("/login");
}
