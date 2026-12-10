import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { deleteStudent } from "./actions";

export const dynamic = "force-dynamic";

export default async function EleveDetail({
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

  const { data: s } = await supabase
    .from("students")
    .select("*")
    .eq("id", id)
    .maybeSingle();
  if (!s) {
    notFound();
  }

  const rows: [string, string][] = [
    ["E-mail", s.email || "—"],
    ["Téléphone", s.phone || "—"],
    ["Notes", s.notes || "—"],
  ];

  return (
    <main className="mx-auto max-w-xl p-4">
      <Link href="/eleves" className="text-sm text-brown-soft">
        ← Élèves
      </Link>
      <h1 className="mb-4 mt-2 text-2xl font-semibold">
        {s.first_name} {s.last_name}
      </h1>

      {erreur && (
        <p className="mb-4 rounded-lg bg-beige p-3 text-sm text-terracotta-dark">
          {erreur === "paiements"
            ? "Suppression impossible : des paiements ou remboursements sont enregistrés pour cet élève."
            : "La suppression a échoué. Réessayez."}
        </p>
      )}

      <dl className="grid gap-3 rounded-xl bg-beige p-4">
        {rows.map(([label, value]) => (
          <div key={label} className="flex justify-between gap-4 text-sm">
            <dt className="text-brown-soft">{label}</dt>
            <dd className="text-right font-medium">{value}</dd>
          </div>
        ))}
      </dl>
      <p className="mt-4 rounded-xl bg-beige p-4 text-sm text-brown-soft">
        Les inscriptions de cet élève apparaissent dans la page de chaque
        formation.
      </p>

      <details className="mt-8 rounded-xl border border-sand p-4">
        <summary className="cursor-pointer text-sm text-terracotta-dark">
          Supprimer cet élève
        </summary>
        <p className="mb-3 mt-3 text-sm text-brown-soft">
          L&apos;élève, ses inscriptions et leurs échéances seront supprimés
          définitivement. Impossible si un paiement ou un remboursement est
          enregistré.
        </p>
        <form action={deleteStudent.bind(null, id)}>
          <button
            type="submit"
            className="rounded-lg bg-terracotta px-4 py-2 text-sm font-medium text-cream"
          >
            Oui, supprimer définitivement
          </button>
        </form>
      </details>
    </main>
  );
}
