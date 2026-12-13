import Link from "next/link";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { getCurrentProject } from "@/lib/project";
import { formatDate, formatMoney } from "@/lib/labels";
import { syncSubscriptions } from "@/lib/subscriptions";
import { setSubscriptionActive } from "./actions";

export const dynamic = "force-dynamic";

export default async function Abonnements() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    redirect("/login");
  }
  const { current } = await getCurrentProject();
  await syncSubscriptions();

  const [{ data: subs }, { data: categories }] = await Promise.all([
    supabase
      .from("subscriptions")
      .select("id, vendor, amount_cents, currency, period, next_date, is_active, category_id")
      .eq("activity_id", current?.id ?? "")
      .order("is_active", { ascending: false })
      .order("vendor"),
    supabase.from("expense_categories").select("id, label"),
  ]);
  const cats = new Map((categories ?? []).map((c) => [c.id, c.label]));

  const monthly = new Map<string, number>();
  for (const s of subs ?? []) {
    if (!s.is_active) continue;
    const m =
      s.period === "annuel"
        ? Math.round(Number(s.amount_cents) / 12)
        : Number(s.amount_cents);
    monthly.set(s.currency, (monthly.get(s.currency) ?? 0) + m);
  }

  return (
    <main className="mx-auto max-w-2xl p-4">
      <div className="mb-1 flex items-center justify-between">
        <h1 className="text-2xl font-semibold">Abonnements</h1>
        <Link
          href="/abonnements/nouveau"
          className="rounded-lg bg-terracotta px-4 py-2 text-sm font-medium text-cream"
        >
          + Nouveau
        </Link>
      </div>
      <p className="mb-4 text-sm text-brown-soft">{current?.name}</p>

      {monthly.size > 0 && (
        <p className="mb-4 rounded-xl bg-beige p-4 text-sm">
          Coût mensuel estimé :{" "}
          <span className="font-medium">
            {[...monthly.entries()]
              .map(([cur, cents]) => formatMoney(cents, cur))
              .join(" · ")}
          </span>
        </p>
      )}

      {!subs || subs.length === 0 ? (
        <p className="rounded-xl bg-beige p-6 text-center text-sm text-brown-soft">
          Aucun abonnement pour le moment.
        </p>
      ) : (
        <ul className="grid gap-3">
          {subs.map((s) => (
            <li
              key={s.id}
              className={`rounded-xl bg-beige p-4 ${s.is_active ? "" : "opacity-60"}`}
            >
              <div className="flex items-start justify-between gap-3">
                <p className="font-medium">{s.vendor}</p>
                <p className="shrink-0 font-medium">
                  {formatMoney(Number(s.amount_cents), s.currency)}
                  <span className="text-sm font-normal text-brown-soft">
                    {s.period === "annuel" ? " / an" : " / mois"}
                  </span>
                </p>
              </div>
              <p className="mt-1 text-sm text-brown-soft">
                {cats.get(s.category_id) ?? ""}
                {s.is_active
                  ? ` · prochain prélèvement le ${formatDate(s.next_date)}`
                  : " · arrêté"}
              </p>
              <form
                action={setSubscriptionActive.bind(null, s.id, !s.is_active)}
                className="mt-2"
              >
                <button
                  type="submit"
                  className="text-sm font-medium text-terracotta"
                >
                  {s.is_active ? "Arrêter" : "Réactiver"}
                </button>
              </form>
            </li>
          ))}
        </ul>
      )}
    </main>
  );
}
