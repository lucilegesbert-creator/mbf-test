import Link from "next/link";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { getCurrentProject } from "@/lib/project";
import { syncSubscriptions } from "@/lib/subscriptions";
import { formatDate, formatMoney } from "@/lib/labels";
import { signOut } from "./actions";

export const dynamic = "force-dynamic";

const KEYS = [
  "sold_cents",
  "potential_cents",
  "collected_gross_cents",
  "fee_stripe_cents",
  "fee_other_cents",
  "net_received_cents",
  "remaining_cents",
  "overdue_cents",
  "expenses_committed_cents",
  "expenses_paid_cents",
];

const KIND: Record<string, string> = {
  paiement: "Paiement",
  remboursement: "Remboursement",
  depense: "Dépense",
};

function Line({
  label,
  value,
  strong,
  alert,
}: {
  label: string;
  value: string;
  strong?: boolean;
  alert?: boolean;
}) {
  return (
    <div
      className={`flex justify-between gap-4 text-sm ${alert ? "text-terracotta-dark" : ""}`}
    >
      <span className={alert ? "" : "text-brown-soft"}>{label}</span>
      <span className={strong ? "font-semibold" : "font-medium"}>{value}</span>
    </div>
  );
}

function Block({
  title,
  children,
}: {
  title: string;
  children: React.ReactNode;
}) {
  return (
    <div className="rounded-xl bg-beige p-4">
      <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-brown-soft">
        {title}
      </p>
      <div className="grid gap-2">{children}</div>
    </div>
  );
}

export default async function Accueil({
  searchParams,
}: {
  searchParams: Promise<{ annee?: string }>;
}) {
  const { annee } = await searchParams;
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    redirect("/login");
  }

  const { current } = await getCurrentProject();
  await syncSubscriptions();
  const activityId = current?.id ?? "";
  const isKa = current?.slug === "ka-francophone";

  const thisYear = new Date().getFullYear();
  const year = Number(annee) || thisYear;

  const [
    { data: trainings },
    { data: results },
    { data: annualAll },
    { data: late },
    { data: lateExp },
    { data: ops },
  ] = await Promise.all([
    supabase.from("trainings").select("id").eq("activity_id", activityId),
    supabase.from("training_results").select("*"),
    supabase.from("annual_results").select("*").eq("activity_id", activityId),
    supabase
      .from("late_installments")
      .select(
        "installment_id, enrollment_id, training_id, first_name, last_name, remaining_cents, currency, days_late, training_name"
      )
      .order("days_late", { ascending: false })
      .limit(50),
    supabase
      .from("expense_status")
      .select("currency, amount_cents")
      .eq("status", "en_retard")
      .eq("activity_id", activityId),
    supabase
      .from("operations")
      .select("record_id, kind, op_date, amount_cents, currency, label, training_name")
      .eq("activity_id", activityId)
      .order("op_date", { ascending: false })
      .limit(8),
  ]);

  const trainingIds = new Set((trainings ?? []).map((t) => String(t.id)));
  const projResults = (results ?? []).filter((r) =>
    trainingIds.has(String(r.training_id))
  );
  const projLate = (late ?? [])
    .filter((l) => trainingIds.has(String(l.training_id)))
    .slice(0, 5);

  const totals = new Map<string, Record<string, number>>();
  for (const r of projResults) {
    const cur = String(r.currency);
    const t =
      totals.get(cur) ?? Object.fromEntries(KEYS.map((k) => [k, 0]));
    for (const k of KEYS) t[k] += Number(r[k] ?? 0);
    totals.set(cur, t);
  }

  const years = Array.from(
    new Set([thisYear, ...(annualAll ?? []).map((a) => Number(a.year))])
  ).sort((a, b) => b - a);
  const annual = (annualAll ?? []).filter((a) => Number(a.year) === year);

  const lateExpByCur = new Map<string, number>();
  for (const x of lateExp ?? []) {
    lateExpByCur.set(
      x.currency,
      (lateExpByCur.get(x.currency) ?? 0) + Number(x.amount_cents)
    );
  }

  const hasData =
    projResults.length > 0 ||
    (annualAll ?? []).length > 0 ||
    (ops ?? []).length > 0;
  const hasLate = projLate.length > 0 || lateExpByCur.size > 0;
  
  return (
    <main className="mx-auto max-w-2xl p-4">
      <h1 className="text-2xl font-semibold">Accueil</h1>
      <p className="mb-4 text-sm text-brown-soft">{current?.name}</p>

      {!hasData && (
        <p className="rounded-xl bg-beige p-6 text-center text-sm text-brown-soft">
          Aucune donnée pour ce projet pour le moment.
        </p>
      )}

      {!isKa && (
        <p className="mb-6 rounded-xl bg-beige p-4 text-sm text-brown-soft">
          Les ventes et les clients de ce projet apparaîtront ici quand son
          module sera créé. En attendant, vous pouvez déjà suivre ses dépenses.
        </p>
      )}

      {hasLate && (
        <section className="mb-6">
          <h2 className="mb-2 text-lg font-semibold">À relancer</h2>
          <ul className="grid gap-2">
            {projLate.map((l) => (
              <li key={l.installment_id}>
                <Link
                  href={`/inscriptions/${l.enrollment_id}`}
                  className="flex items-start justify-between gap-3 rounded-xl bg-beige p-3"
                >
                  <span className="text-sm">
                    <span className="font-medium">
                      {l.first_name} {l.last_name}
                    </span>
                    <span className="block text-brown-soft">
                      {l.training_name} · {l.days_late} j de retard
                    </span>
                  </span>
                  <span className="shrink-0 text-sm font-semibold text-terracotta-dark">
                    {formatMoney(Number(l.remaining_cents), l.currency)}
                  </span>
                </Link>
              </li>
            ))}
            {[...lateExpByCur.entries()].map(([cur, cents]) => (
              <li key={cur}>
                <Link
                  href="/depenses"
                  className="flex items-center justify-between rounded-xl bg-beige p-3 text-sm"
                >
                  <span>Dépenses en retard de paiement</span>
                  <span className="font-semibold text-terracotta-dark">
                    {formatMoney(cents, cur)}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}

      {[...totals.entries()].map(([cur, t]) => {
        const m = (c: number) => formatMoney(c, cur);
        const result = t.net_received_cents - t.expenses_committed_cents;
        const forecast = result + t.remaining_cents;
        const cash = t.net_received_cents - t.expenses_paid_cents;
        return (
          <section key={cur} className="mb-6">
            <h2 className="mb-2 text-lg font-semibold">
              Toutes formations · {cur}
            </h2>
            <div className="grid gap-3">
              <Block title="Ventes">
                <Line label="CA vendu" value={m(t.sold_cents)} strong />
                <Line label="Potentiel (pré-inscrits)" value={m(t.potential_cents)} />
              </Block>
              <Block title="Trésorerie">
                <Line
                  label="Encaissé brut (paiements − remboursements)"
                  value={m(t.collected_gross_cents)}
                />
                <Line label="Frais Stripe" value={m(t.fee_stripe_cents)} />
                {t.fee_other_cents > 0 && (
                  <Line label="Autres frais" value={m(t.fee_other_cents)} />
                )}
                <Line label="Net reçu" value={m(t.net_received_cents)} strong />
                <Line label="Reste à percevoir" value={m(t.remaining_cents)} />
                {t.overdue_cents > 0 && (
                  <Line label="dont en retard" value={m(t.overdue_cents)} alert />
                )}
                <Line label="Dépenses payées" value={m(t.expenses_paid_cents)} />
                <Line label="Solde de trésorerie" value={m(cash)} strong />
              </Block>
              <Block title="Résultat">
                <Line
                  label="Dépenses engagées"
                  value={m(t.expenses_committed_cents)}
                />
                <Line label="Résultat (net reçu − dépenses)" value={m(result)} strong />
                <Line
                  label="Résultat prévisionnel (+ reste à percevoir)"
                  value={m(forecast)}
                />
              </Block>
            </div>
          </section>
        );
      })}

      <section className="mb-6">
        <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-lg font-semibold">Année {year}</h2>
          <div className="flex gap-2">
            {years.map((y) => (
              <Link
                key={y}
                href={`/?annee=${y}`}
                className={`rounded-full px-3 py-1 text-sm ${
                  y === year
                    ? "bg-terracotta text-cream"
                    : "bg-sand text-brown"
                }`}
              >
                {y}
              </Link>
            ))}
          </div>
        </div>
        {annual.length === 0 ? (
          <p className="rounded-xl bg-beige p-4 text-sm text-brown-soft">
            Aucune opération en {year}.
          </p>
        ) : (
          <div className="grid gap-3">
            {annual.map((a) => {
              const cur = String(a.currency);
              const m = (c: number) => formatMoney(Number(c), cur);
              return (
                <Block key={cur} title={`Devise ${cur} · base paiements réels`}>
                  <Line label="Net reçu" value={m(a.net_received_cents)} />
                  <Line label="dont frais Stripe" value={m(a.fee_stripe_cents)} />
                  <Line label="Dépenses payées" value={m(a.expenses_paid_cents)} />
                  <Line
                    label="Résultat de trésorerie"
                    value={m(a.result_cash_cents)}
                    strong
                  />
                  <Line
                    label="Dépenses engagées (à leur date)"
                    value={m(a.expenses_committed_cents)}
                  />
                  <Line
                    label="Résultat avec dépenses engagées"
                    value={m(a.result_engaged_cents)}
                    strong
                  />
                </Block>
              );
            })}
          </div>
        )}
      </section>

      {projResults.length > 0 && (
        <section className="mb-6">
          <h2 className="mb-2 text-lg font-semibold">Résultat par formation</h2>
          <ul className="grid gap-2">
            {projResults.map((r) => (
              <li key={`${r.training_id}-${r.currency}`}>
                <Link
                  href={`/formations/${r.training_id}`}
                  className="block rounded-xl bg-beige p-3"
                >
                  <div className="flex items-start justify-between gap-3">
                    <p className="text-sm font-medium">{r.training_name}</p>
                    <p className="shrink-0 text-sm font-semibold">
                      {formatMoney(Number(r.result_cents), r.currency)}
                    </p>
                  </div>
                  <p className="mt-1 text-xs text-brown-soft">
                    Vendu {formatMoney(Number(r.sold_cents), r.currency)} · net
                    reçu {formatMoney(Number(r.net_received_cents), r.currency)}{" "}
                    · prévisionnel{" "}
                    {formatMoney(Number(r.forecast_result_cents), r.currency)}
                  </p>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}

      {(ops ?? []).length > 0 && (
        <section className="mb-6">
          <h2 className="mb-2 text-lg font-semibold">Dernières opérations</h2>
          <ul className="grid gap-2">
            {(ops ?? []).map((o) => (
              <li
                key={`${o.kind}-${o.record_id}`}
                className="flex items-start justify-between gap-3 rounded-xl bg-beige p-3"
              >
                <span className="text-sm">
                  <span className="font-medium">
                    {KIND[o.kind] ?? o.kind} · {o.label}
                  </span>
                  <span className="block text-brown-soft">
                    {formatDate(o.op_date)}
                    {o.training_name ? ` · ${o.training_name}` : ""}
                  </span>
                </span>
                <span
                  className={`shrink-0 text-sm font-semibold ${
                    Number(o.amount_cents) < 0 ? "text-terracotta-dark" : "text-sage-dark"
                  }`}
                >
                  {formatMoney(Number(o.amount_cents), o.currency)}
                </span>
              </li>
            ))}
          </ul>
        </section>
      )}

            <p className="mt-8 text-sm">
        <Link href="/export" className="font-medium text-terracotta">
          Exporter mes données (CSV)
        </Link>
      </p>
      <form action={signOut} className="mt-8">
        <button
          type="submit"
          className="rounded-lg border border-sand px-4 py-2 text-sm text-brown-soft"
        >
          Déconnexion
        </button>
      </form>
    </main>
  );
}
