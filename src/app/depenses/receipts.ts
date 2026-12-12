"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";

export async function addAttachment(
  expenseId: string,
  path: string,
  filename: string,
  mime: string,
  size: number
): Promise<{ ok: boolean }> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    return { ok: false };
  }

  const { data: x } = await supabase
    .from("expenses")
    .select("workspace_id")
    .eq("id", expenseId)
    .maybeSingle();
  if (!x || !path.startsWith(`${x.workspace_id}/expenses/${expenseId}/`)) {
    return { ok: false };
  }

  const { error } = await supabase.from("attachments").insert({
    workspace_id: x.workspace_id,
    expense_id: expenseId,
    storage_path: path,
    filename,
    mime_type: mime,
    size_bytes: size,
  });
  if (error) {
    await supabase.storage.from("receipts").remove([path]);
    return { ok: false };
  }

  revalidatePath("/depenses");
  return { ok: true };
}
