import { cookies } from "next/headers";
import { createClient } from "@/lib/supabase/server";

export type Project = {
  id: string;
  slug: string;
  name: string;
  workspace_id: string;
};

export async function getCurrentProject(): Promise<{
  projects: Project[];
  current: Project | null;
}> {
  const supabase = await createClient();
  const { data } = await supabase
    .from("activities")
    .select("id, slug, name, workspace_id")
    .eq("is_active", true)
    .order("created_at");
  const projects = (data ?? []) as Project[];
  const store = await cookies();
  const slug = store.get("projet")?.value;
  const current = projects.find((p) => p.slug === slug) ?? projects[0] ?? null;
  return { projects, current };
}
