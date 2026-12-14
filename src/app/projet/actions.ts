"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";

export async function setProject(formData: FormData) {
  const slug = String(formData.get("slug") ?? "");
  if (/^[a-z0-9-]{1,50}$/.test(slug)) {
    const store = await cookies();
    store.set("projet", slug, {
      path: "/",
      maxAge: 60 * 60 * 24 * 365,
      sameSite: "lax",
      secure: true,
      httpOnly: true,
    });
  }
  revalidatePath("/", "layout");
  redirect(slug === "perso" ? "/perso" : "/");
}
