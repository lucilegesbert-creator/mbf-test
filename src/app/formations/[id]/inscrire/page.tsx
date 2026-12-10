import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { createEnrollment } from "./actions";

export const dynamic = "force-dynamic";

const field =
  "w-full rounded-lg border border-sand bg-white px-3 py-3 text-base text-brown";

export default async function Inscrire({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ erreur?: string }>;
}) {
  const { id } = await params;
  const { erreur } = await searchParams;
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    redirect("/login");
  }

  const { data: t } = await supabase
    .from("trainings")
    .select("id, name, currency")
    .eq("id", id)
    .maybeSingle();
  if (!t) {
    notFound();
  }

  const { data: students } = await supabase
    .from("students")
    .select("id, first_name, last_name")
    .order("last_name")
    .order("first_name");

  return (
    <main className="mx-auto max-w-xl p-4">
      <Link href={`/formations/${id}`} className="text-sm text-brown-soft">
        ← {t.name}
      </Link>
      <h1 className="mb-4 mt-2 text-2xl font-semibold">Inscrire un élève</h1>

      {erreur && (
        <p className="mb-4 rounded-lg bg-beige p-3 text-sm text-terracotta-dark">
          {erreur === "doublon"
            ? "Cet élève est déjà inscrit à cette formation."
            : "Enregistrement impossible. Vérifiez l'élève et le prix (ex. 1200 ou 1200,50)."}
        </p>
      )}

      {!students || students.length === 0 ? (
        <p className="rounded-xl bg-beige p-4 text-sm">
          Aucun élève pour le moment.{" "}
          <Link href="/eleves/nouveau" className="font-medium text-terracotta">
            Créer un élève
          </Link>
        </p>
      ) : (
        <form action={createEnrollment.bind(null, id)} className="grid gap-4">
          <label className="grid gap-1 text-sm">
            Élève *
            <select name="student_id" required defaultValue="" className={field}>
              <option value="" disabled>
                Choisir un élève
              </option>
              {students.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.last_name} {s.first_name}
                </option>
              ))}
            </select>
          </label>
          <label className="grid gap-1 text-sm">
            Prix convenu ({t.currency}) *
            <input
              name="price"
              required
              inputMode="decimal"
              placeholder="1200"
              className={field}
            />
          </label>
          <label className="grid gap-1 text-sm">
            Statut
            <select name="status" defaultValue="confirme" className={field}>
              <option value="pre_inscrit">Pré-inscrit</option>
              <option value="confirme">Confirmé</option>
            </select>
          </label>
          <button
            type="submit"
            className="rounded-lg bg-terracotta px-4 py-3 text-base font-medium text-cream"
          >
            Inscrire
          </button>
        </form>
      )}
    </main>
  );
}
