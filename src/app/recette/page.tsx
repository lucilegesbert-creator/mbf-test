import Link from "next/link";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { formatMoney } from "@/lib/labels";

export const dynamic = "force-dynamic";

function norm(s: string) {
  return s
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase();
}

export default async function Recette({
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

  const [{ data: balances }, { data: students }, { data: trainings }] =
    await Promise.all([
      supabase
        .from("enrollment_balances")
        .select("enrollment_id, student_id, training_id, currency, remaining_cents")
        .eq("status", "confirme")
        .gt("remaining_cents", 0),
      supabase.from("students").select("id, first_name, last_name"),
      supabase.from("trainings").select("id, name"),
    ]);

  const studs = new Map((students ?? []).map((s) => [s.id, s]));
  const trs = new Map((trainings ?? []).map((t) => [t.id, t.name]));

  const term = norm((q ?? "").trim());
  const list = (balances ?? [])
    .map((b) => {
      const s = studs.get(b.student_id);
      return {
        id: b.enrollment_id,
        name: s ? `${s.last_name} ${s.first_name}` : "Élève",
        training: trs.get(b.training_id) ?? "",
        remaining: Number(b.remaining_cents),
        currency: b.currency as string,
      };
    })
    .filter((x) => !term || norm(`${x.name} ${x.training}`).includes(term))
    .sort((a, b) => a.name.localeCompare(b.name, "fr"));

  return (
    <main className="mx-auto max-w-xl p-4">
      <Link href="/nouvelle" className="text-sm text-brown-soft">
        ← Nouvelle opération
      </Link>
      <h1 className="mb-4 mt-2 text-2xl font-semibold">Recette : quel élève ?</h1>

      <form className="mb-4">
        <input
          name="q"
          defaultValue={q ?? ""}
          autoFocus
          placeholder="Rechercher un nom"
          className="w-full rounded-lg border border-sand bg-white px-3 py-3 text-base"
        />
      </form>

      {list.length === 0 ? (
        <p className="rounded-xl bg-beige p-6 text-center text-sm text-brown-soft">
          {term
            ? "Aucun résultat."
            : "Aucun inscrit confirmé avec un solde à payer."}
        </p>
      ) : (
        <ul className="grid gap-3">
          {list.map((x) => (
            <li key={x.id}>
              <Link
                href={`/inscriptions/${x.id}/paiement`}
                className="flex items-start justify-between gap-3 rounded-xl bg-beige p-4"
              >
                <span>
                  <span className="block font-medium">{x.name}</span>
                  <span className="block text-sm text-brown-soft">
                    {x.training}
                  </span>
                </span>
                <span className="shrink-0 text-sm text-brown-soft">
                  reste {formatMoney(x.remaining, x.currency)}
                </span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </main>
  );
}
