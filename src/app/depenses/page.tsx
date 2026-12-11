import Link from "next/link";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { formatDate, formatMoney } from "@/lib/labels";
import { deleteExpense, markExpensePaid } from "./actions";

export const dynamic = "force-dynamic";

const STATUS: Record<string, string> = {
  payee: "Payée",
  a_payer: "À payer",
  en_retard: "En retard",
};

const BADGE: Record<string, string> = {
  payee: "bg-sage text-cream",
  a_payer: "bg-sand text-brown",
  en_retard: "bg-terracotta text-cream",
};

export default async function Depenses() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    redirect("/login");
  }

  const [{ data: expenses }, { data: categories }, { data: trainings }] =
    await Promise.all([
      supabase
        .from("expense_status")
        .select(
          "id, incurred_on, due_date, paid_at, currency, amount_cents, vendor, notes, category_id, training_id, status"
        )
        .order("incurred_on", { ascending: false }),
      supabase.from("expense_categories").select("id, label"),
      supabase.from("trainings").select("id, name"),
    ]);

  const cats = new Map((categories ?? []).map((c) => [c.id, c.label]));
  const trs = new Map((trainings ?? []).map((t) => [t.id, t.name]));

  const unpaid = new Map<string, number>();
  for (const x of expenses ?? []) {
    if (x.status !== "payee") {
      unpaid.set(x.currency, (unpaid.get(x.currency) ?? 0) + x.amount_cents);
    }
  }

  return (
    <main className="mx-auto max-w-2xl p-4">
      <div className="mb-4 flex items-center justify-between">
        <h1 className="text-2xl font-semibold">Dépenses</h1>
        <Link
          href="/depenses/nouvelle"
          className="rounded-lg bg-terracotta px-4 py-2 text-sm font-medium text-cream"
        >
          + Nouvelle
        </Link>
      </div>

      {unpaid.size > 0 && (
        <p className="mb-4 rounded-xl bg-beige p-4 text-sm">
          Reste à payer :{" "}
          <span className="font-medium">
            {[...unpaid.entries()]
              .map(([cur, cents]) => formatMoney(cents, cur))
              .join(" · ")}
          </span>
        </p>
      )}

      {!expenses || expenses.length === 0 ? (
        <p className="rounded-xl bg-beige p-6 text-center text-sm text-brown-soft">
          Aucune dépense pour le moment.
        </p>
      ) : (
        <ul className="grid gap-3">
          {expenses.map((x) => (
            <li key={x.id} className="rounded-xl bg-beige p-4">
              <div className="flex items-start justify-between gap-3">
                <p className="font-medium">
                  {formatMoney(x.amount_cents, x.currency)} ·{" "}
                  {cats.get(x.category_id) ?? "Dépense"}
                </p>
                <span
                  className={`rounded-full px-2 py-0.5 text-xs ${BADGE[x.status] ?? BADGE.a_payer}`}
                >
                  {STATUS[x.status] ?? x.status}
                </span>
              </div>
              <p className="mt-1 text-sm text-brown-soft">
                {formatDate(x.incurred_on)}
                {x.vendor ? ` · ${x.vendor}` : ""}
                {x.training_id ? ` · ${trs.get(x.training_id) ?? ""}` : ""}
              </p>
              <p className="text-sm text-brown-soft">
                {x.paid_at
                  ? `Payée le ${formatDate(x.paid_at)}`
                  : x.due_date
                    ? `Échéance le ${formatDate(x.due_date)}`
                    : "Sans échéance"}
              </p>
              <div className="mt-2 flex gap-4">
                {!x.paid_at && (
                  <form action={markExpensePaid.bind(null, x.id)}>
                    <button
                      type="submit"
                      className="text-sm font-medium text-terracotta"
                    >
                      Marquer payée
                    </button>
                  </form>
                )}
                <details>
                  <summary className="cursor-pointer text-sm text-terracotta-dark">
                    Supprimer
                  </summary>
                  <form
                    action={deleteExpense.bind(null, x.id)}
                    className="mt-2"
                  >
                    <button
                      type="submit"
                      className="rounded-lg bg-terracotta px-3 py-1 text-sm text-cream"
                    >
                      Confirmer la suppression
                    </button>
                  </form>
                </details>
              </div>
            </li>
          ))}
        </ul>
      )}
    </main>
  );
}
