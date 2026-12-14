import Link from "next/link";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { formatDate, formatMoney } from "@/lib/labels";
import { deletePersonalExpense } from "../actions";

export const dynamic = "force-dynamic";

export default async function DepensesPerso() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    redirect("/login");
  }

  const [{ data: rows }, { data: cats }] = await Promise.all([
    supabase
      .from("personal_expenses")
      .select("id, spent_on, currency, amount_cents, category_id, notes")
      .order("spent_on", { ascending: false })
      .order("created_at", { ascending: false })
      .limit(100),
    supabase.from("personal_expense_categories").select("id, label"),
  ]);
  const labels = new Map((cats ?? []).map((c) => [c.id, c.label]));

  return (
    <main className="mx-auto max-w-2xl p-4">
      <div className="mb-1 flex items-center justify-between">
        <h1 className="text-2xl font-semibold">Dépenses perso</h1>
        <Link
          href="/perso/depenses/nouvelle"
          className="rounded-lg bg-terracotta px-4 py-2 text-sm font-medium text-cream"
        >
          + Nouvelle
        </Link>
      </div>
      <p className="mb-4 text-sm text-brown-soft">Visible par vous seule</p>

      {!rows || rows.length === 0 ? (
        <p className="rounded-xl bg-beige p-6 text-center text-sm text-brown-soft">
          Aucune dépense pour le moment.
        </p>
      ) : (
        <ul className="grid gap-3">
          {rows.map((r) => (
            <li key={r.id} className="rounded-xl bg-beige p-4">
              <div className="flex items-start justify-between gap-3">
                <p className="font-medium">
                  {labels.get(r.category_id) ?? "Dépense"}
                </p>
                <p className="shrink-0 font-medium">
                  {formatMoney(Number(r.amount_cents), r.currency)}
                </p>
              </div>
              <p className="mt-1 text-sm text-brown-soft">
                {formatDate(r.spent_on)}
                {r.notes ? ` · ${r.notes}` : ""}
              </p>
              <details className="mt-2">
                <summary className="cursor-pointer text-sm text-terracotta-dark">
                  Supprimer
                </summary>
                <form action={deletePersonalExpense.bind(null, r.id)} className="mt-2">
                  <button
                    type="submit"
                    className="rounded-lg bg-terracotta px-3 py-1 text-sm text-cream"
                  >
                    Confirmer la suppression
                  </button>
                </form>
              </details>
            </li>
          ))}
        </ul>
      )}
    </main>
  );
}
