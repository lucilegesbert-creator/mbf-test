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
  isOwner: boolean;
  isPersonal: boolean;
}> {
  const supabase = await createClient();
  const { data } = await supabase
    .from("activities")
    .select("id, slug, name, workspace_id")
    .eq("is_active", true)
    .order("created_at");
  const projects = (data ?? []) as Project[];

  const {
    data: { user },
  } = await supabase.auth.getUser();
  let isOwner = false;
  if (user) {
    const { data: me } = await supabase
      .from("workspace_members")
      .select("role")
      .eq("user_id", user.id)
      .eq("role", "owner")
      .limit(1);
    isOwner = (me ?? []).length > 0;
  }

  const store = await cookies();
  const slug = store.get("projet")?.value;
  const isPersonal = slug === "perso" && isOwner;
  const current = projects.find((p) => p.slug === slug) ?? projects[0] ?? null;
  return { projects, current, isOwner, isPersonal };
}
