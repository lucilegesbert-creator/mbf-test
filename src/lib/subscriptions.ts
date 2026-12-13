import { createClient } from "@/lib/supabase/server";

export async function syncSubscriptions() {
  try {
    const supabase = await createClient();
    await supabase.rpc("generate_subscription_expenses");
  } catch {
    // La création automatique ne doit jamais bloquer une page.
  }
}
