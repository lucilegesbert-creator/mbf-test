import { createClient } from "@/lib/supabase/server";
import { getCurrentProject } from "@/lib/project";
import { csvResponse } from "@/lib/csv";
import { buildExport } from "@/lib/export-data";

export const dynamic = "force-dynamic";

export async function GET(
  _req: Request,
  ctx: { params: Promise<{ type: string }> }
) {
  const { type } = await ctx.params;
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    return new Response("Non connecté", { status: 401 });
  }
  const { isOwner } = await getCurrentProject();
  try {
    const out = await buildExport(type, supabase, isOwner);
    if (!out) {
      return new Response("Export inconnu", { status: 404 });
    }
    return csvResponse(out.filename, out.headers, out.rows);
  } catch {
    return new Response("Export impossible", { status: 500 });
  }
}
