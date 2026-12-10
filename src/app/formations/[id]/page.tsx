import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { TRAINING_STATUS, formatDate, formatMoney } from "@/lib/labels";
import { ENROLLMENT_STATUS } from "@/lib/money";

export const dynamic = "force-dynamic";

export default async function FormationDetail({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    redirect("/login");
  }

  const { data: t } = await supabase
    .from("trainings")
    .select("*")
    .eq("id", id)
    .maybeSingle();
  if (!t) {
    notFound();
  }

  const { data: balances } = await supabase
    .from("enrollment_balances")
    .select(
      "enrollment_id, student_id, status, agreed_price_cents, currency, net_collected_cents, remaining_cents, overdue_cents"
    )
    .eq("training_id", id);

  const ids = (balances ?? []).map((b) => b.student_id);
  const { data: studs } = ids.length
    ? await supabase
        .from("students")
        .select("id, first_name, last_name")
        .in("id", ids)
    : { data: [] };
  const names = new Map(
    (studs ?? []).map((s) => [s.id, `${s.first_name} ${s.last_name}`])
  );

  const rows: [string, string][] = [
    ["Lieu", [t.city, t.country].filter(Boolean).join(", ") || "—"],
    [
      "Dates",
      t.start_date
        ? `${formatDate(t.start_date)}${t.end_date ? " au " + formatDate(t.end_date) : ""}`
        : "—",
    ],
    ["Devise", t.currency],
    ["Capacité", t.capacity ? String(t.capacity) : "—"],
    ["Statut", TRAINING_STATUS[t.status] ?? t.status],
  ];

  return (
    <main className="mx-auto max-w-xl p-4">
      <Link href="/formations" className="text-sm text-brown-soft">
        ← Formations
      </Link>
      <div className="mb-4 mt-2 flex items-start justify-between gap-3">
        <h1 className="text-2xl font-semibold">{t.name}</h1>
        <Link
          href={`/formations/${t.id}/modifier`}
          className="shrink-0 rounded-lg border border-terracotta px-3 py-2 text-sm font-medium text-terracotta"
        >
          Modifier
        </Link>
      </div>
      <dl className="grid gap-3 rounded-xl bg-beige p-4">
        {rows.map(([label, value]) => (
          <div key={label} className="flex justify-between gap-4 text-sm">
            <dt className="text-brown-soft">{label}</dt>
            <dd className="text-right font-medium">{value}</dd>
          </div>
        ))}
      </dl>

      <div className="mb-3 mt-8 flex items-center justify-between">
        <h2 className="text-lg font-semibold">Inscrits</h2>
        <Link
          href={`/formations/${t.id}/inscrire`}
          className="rounded-lg bg-terracotta px-4 py-2 text-sm font-medium text-cream"
        >
          + Inscrire un élève
        </Link>
      </div>

      {!balances || balances.length === 0 ? (
        <p className="rounded-xl bg-beige p-6 text-center text-sm text-brown-soft">
          Aucun inscrit pour le moment.
        </p>
      ) : (
        <ul className="grid gap-3">
          {balances.map((b) => (
            <li key={b.enrollment_id} className="rounded-xl bg-beige p-4">
              <div className="flex items-start justify-between gap-3">
                <p className="font-medium">
                  {names.get(b.student_id) ?? "Élève"}
                </p>
                <span className="rounded-full bg-sage px-2 py-0.5 text-xs text-cream">
                  {ENROLLMENT_STATUS[b.status] ?? b.status}
                </span>
              </div>
              <p className="mt-1 text-sm text-brown-soft">
                Prix convenu : {formatMoney(b.agreed_price_cents, b.currency)}
              </p>
              {b.status === "confirme" && (
                <p className="text-sm text-brown-soft">
                  Payé : {formatMoney(b.net_collected_cents, b.currency)} · Reste :{" "}
                  {formatMoney(b.remaining_cents, b.currency)}
                </p>
              )}
              {b.overdue_cents > 0 && (
                <p className="text-sm font-medium text-terracotta-dark">
                  En retard : {formatMoney(b.overdue_cents, b.currency)}
                </p>
              )}
                          <Link
                href={`/inscriptions/${b.enrollment_id}`}
                className="mt-2 inline-block text-sm font-medium text-terracotta"
              >
                Voir l&apos;échéancier
              </Link></li>
          ))}
        </ul>
      )}
    </main>
  );
}
