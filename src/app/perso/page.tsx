import Link from "next/link";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { getCurrentProject } from "@/lib/project";
import { formatMoney } from "@/lib/labels";

export const dynamic = "force-dynamic";

type Cat = { id: string; label: string; is_saving: boolean };
type Row = {
  amount_cents: number;
  currency: string;
  category_id: string;
  spent_on: string;
};

function aggregate(list: Row[], catMap: Map<string, Cat>) {
  const byCur = new Map<string, Map<string, number>>();
  for (const r of list) {
    const m = byCur.get(r.currency) ?? new Map<string, number>();
    m.set(r.category_id, (m.get(r.category_id) ?? 0) + Number(r.amount_cents));
    byCur.set(r.currency, m);
  }
  return [...byCur.entries()].map(([currency, m]) => ({
    currency,
    items: [...m.entries()]
      .map(([id, cents]) => ({
        label: catMap.get(id)?.label ?? "Autre",
        saving: catMap.get(id)?.is_saving ?? false,
        cents,
      }))
      .sort((a, b) => b.cents - a.cents),
  }));
}

function Breakdown({
  title,
  groups,
}: {
  title: string;
  groups: ReturnType<typeof aggregate>;
}) {
  return (
    <section className="mb-6">
      <h2 className="mb-2 text-lg font-semibold">{title}</h2>
      {groups.length === 0 ? (
        <p className="rounded-xl bg-beige p-4 text-sm text-brown-soft">
          Aucune dépense.
        </p>
      ) : (
        <div className="grid gap-3">
          {groups.map((g) => {
            const spent = g.items
              .filter((i) => !i.saving)
              .reduce((s, i) => s + i.cents, 0);
            const saved = g.items
              .filter((i) => i.saving)
              .reduce((s, i) => s + i.cents, 0);
            return (
              <div key={g.currency} className="rounded-xl bg-beige p-4">
                <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-brown-soft">
                  Devise {g.currency}
                </p>
                <div className="grid gap-2">
                  {g.items.map((i) => (
                    <div
                      key={i.label}
                      className="flex justify-between gap-4 text-sm"
                    >
                      <span className="text-brown-soft">
                        {i.label}
                        {i.saving ? " (investi)" : ""}
                      </span>
                      <span className="font-medium">
                        {formatMoney(i.cents, g.currency)}
                      </span>
                    </div>
                  ))}
                  <div className="mt-1 flex justify-between gap-4 border-t border-sand pt-2 text-sm">
                    <span>Total dépensé</span>
                    <span className="font-semibold">
                      {formatMoney(spent, g.currency)}
                    </span>
                  </div>
                  {saved > 0 && (
                    <div className="flex justify-between gap-4 text-sm">
                      <span>Total investi</span>
                      <span className="font-semibold">
                        {formatMoney(saved, g.currency)}
                      </span>
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}

export default async function Perso() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    redirect("/login");
  }
  const { isOwner } = await getCurrentProject();
  if (!isOwner) {
    return (
      <main className="mx-auto max-w-xl p-4">
        <p className="rounded-xl bg-beige p-6 text-center text-sm text-brown-soft">
          Cet espace est réservé au propriétaire.
        </p>
      </main>
    );
  }

  const now = new Date();
  const year = now.getUTCFullYear();
  const monthStart = `${year}-${String(now.getUTCMonth() + 1).padStart(2, "0")}-01`;

  const [{ data: balances }, { data: cats }, { data: rows }] =
    await Promise.all([
      supabase.from("personal_balance").select("*"),
      supabase
        .from("personal_expense_categories")
        .select("id, label, is_saving"),
      supabase
        .from("personal_expenses")
        .select("amount_cents, currency, category_id, spent_on")
        .gte("spent_on", `${year}-01-01`),
    ]);

  const catMap = new Map<string, Cat>(
    ((cats ?? []) as Cat[]).map((c) => [c.id, c])
  );
  const all = (rows ?? []) as Row[];
  const month = all.filter((r) => r.spent_on >= monthStart);

  return (
    <main className="mx-auto max-w-2xl p-4">
      <h1 className="text-2xl font-semibold">Solde perso</h1>
      <p className="mb-4 text-sm text-brown-soft">Visible par vous seule</p>

      {!balances || balances.length === 0 ? (
        <p className="mb-6 rounded-xl bg-beige p-6 text-center text-sm text-brown-soft">
          Aucun virement ni dépense pour le moment.{" "}
          <Link
            href="/perso/depenses/nouvelle"
            className="font-medium text-terracotta"
          >
            Ajouter une dépense
          </Link>
        </p>
      ) : (
        <div className="mb-6 grid gap-3">
          {balances.map((b) => {
            const cur = String(b.currency);
            const m = (c: number) => formatMoney(Number(c), cur);
            return (
              <div key={cur} className="rounded-xl bg-beige p-4">
                <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-brown-soft">
                  Devise {cur}
                </p>
                <div className="grid gap-2 text-sm">
                  <div className="flex justify-between gap-4">
                    <span className="text-brown-soft">Reçu du pro</span>
                    <span className="font-medium">{m(b.received_cents)}</span>
                  </div>
                  <div className="flex justify-between gap-4">
                    <span className="text-brown-soft">Dépensé</span>
                    <span className="font-medium">{m(b.spent_cents)}</span>
                  </div>
                  <div className="flex justify-between gap-4">
                    <span className="text-brown-soft">Investi</span>
                    <span className="font-medium">{m(b.saved_cents)}</span>
                  </div>
                  <div className="mt-1 flex justify-between gap-4 border-t border-sand pt-2">
                    <span>Solde</span>
                    <span className="font-semibold">{m(b.balance_cents)}</span>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      <Breakdown title="Ce mois-ci" groups={aggregate(month, catMap)} />
      <Breakdown title={`Année ${year}`} groups={aggregate(all, catMap)} />
    </main>
  );
}
