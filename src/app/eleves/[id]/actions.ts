"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";

export async function deleteStudent(studentId: string) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    redirect("/login");
  }

  const { data: enr } = await supabase
    .from("enrollments")
    .select("id, training_id")
    .eq("student_id", studentId);
  const ids = (enr ?? []).map((e) => e.id);

  if (ids.length > 0) {
    const [{ count: payments }, { count: refunds }] = await Promise.all([
      supabase
        .from("payments")
        .select("id", { count: "exact", head: true })
        .in("enrollment_id", ids),
      supabase
        .from("refunds")
        .select("id", { count: "exact", head: true })
        .in("enrollment_id", ids),
    ]);
    if ((payments ?? 0) > 0 || (refunds ?? 0) > 0) {
      redirect(`/eleves/${studentId}?erreur=paiements`);
    }

    const { error: e1 } = await supabase
      .from("installments")
      .delete()
      .in("enrollment_id", ids);
    if (e1) {
      redirect(`/eleves/${studentId}?erreur=1`);
    }
    const { error: e2 } = await supabase
      .from("enrollments")
      .delete()
      .in("id", ids);
    if (e2) {
      redirect(`/eleves/${studentId}?erreur=1`);
    }
  }

  const { error } = await supabase
    .from("students")
    .delete()
    .eq("id", studentId);
  if (error) {
    redirect(`/eleves/${studentId}?erreur=1`);
  }

  revalidatePath("/eleves");
  for (const e of enr ?? []) {
    revalidatePath(`/formations/${e.training_id}`);
  }
  redirect("/eleves");
}
