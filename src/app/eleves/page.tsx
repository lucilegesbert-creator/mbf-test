import Link from "next/link";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

export default async function Eleves({
  searchParams,
}: {
  searchParams: Promise<{ q?: string }>;
}) {
  const { q } = await searchParams;
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    redirect("/login");
  }

  let query = supabase
    .from("students")
    .select("id, first_name, last_name, email, phone")
    .order("last_name")
    .order("first_name");
  const term = (q ?? "").trim().replace(/[%,()]/g, "");
  if (term) {
    query = query.or(
      `last_name.ilike.%${term}%,first_name.ilike.%${term}%,email.ilike.%${term}%`
    );
  }
  const { data: students } = await query;

  return (
    <main className="mx-auto max-w-2xl p-4">
      <div className="mb-4 flex items-center justify-between">
        <h1 className="text-2xl font-semibold">Élèves</h1>
        <Link
          href="/eleves/nouveau"
          className="rounded-lg bg-terracotta px-4 py-2 text-sm font-medium text-cream"
        >
          + Nouveau
        </Link>
      </div>

      <form className="mb-4">
        <input
          name="q"
          defaultValue={q ?? ""}
          placeholder="Rechercher un nom, un prénom, un e-mail"
          className="w-full rounded-lg border border-sand bg-white px-3 py-3 text-base"
        />
      </form>

      {!students || students.length === 0 ? (
        <p className="rounded-xl bg-beige p-6 text-center text-sm text-brown-soft">
          {term ? "Aucun résultat." : "Aucun élève pour le moment."}
        </p>
      ) : (
        <ul className="grid gap-3">
          {students.map((s) => (
            <li key={s.id}>
              <Link href={`/eleves/${s.id}`} className="block rounded-xl bg-beige p-4">
                <p className="font-medium">
                  {s.first_name} {s.last_name}
                </p>
                <p className="mt-1 text-sm text-brown-soft">
                  {[s.email, s.phone].filter(Boolean).join(" · ") || "—"}
                </p>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </main>
  );
}
