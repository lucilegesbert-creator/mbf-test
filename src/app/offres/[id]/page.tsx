import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { formatMoney } from "@/lib/labels";
import { KIND_LABEL } from "@/lib/offers";

export const dynamic = "force-dynamic";

export default async function OffreDetail({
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

  const { data: o } = await supabase
    .from("trainings")
    .select("id, name, kind, currency, default_price_cents, default_installments")
    .eq("id", id)
    .maybeSingle();
  if (!o) {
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

  return (
    <main className="mx-auto max-w-xl p-4">
      <Link href="/offres" className="text-sm text-brown-soft">
        ← Offres
      </Link>
      <h1 className="mb-1 mt-2 text-2xl font-semibold">{o.name}</h1>
      <p className="mb-4 text-sm text-brown-soft">
        {KIND_LABEL[o.kind] ?? o.kind}
        {o.default_price_cents !== null
          ? ` · ${formatMoney(Number(o.default_price_cents), o.currency)}`
          : ""}
        {` · en ${o.default_installments} fois`}
      </p>

      <div className="mb-3 flex items-center justify-between">
        <h2 className="text-lg font-semibold">Clients</h2>
        <Link
          href={`/offres/${o.id}/vendre`}
          className="rounded-lg bg-terracotta px-4 py-2 text-sm font-medium text-cream"
        >
          + Nouvelle vente
        </Link>
      </div>

      {!balances || balances.length === 0 ? (
        <p className="rounded-xl bg-beige p-6 text-center text-sm text-brown-soft">
          Aucune vente pour le moment.
        </p>
      ) : (
        <ul className="grid gap-3">
          {balances.map((b) => (
            <li key={b.enrollment_id} className="rounded-xl bg-beige p-4">
              <p className="font-medium">{names.get(b.student_id) ?? "Client"}</p>
              <p className="mt-1 text-sm text-brown-soft">
                Prix : {formatMoney(b.agreed_price_cents, b.currency)} · Payé :{" "}
                {formatMoney(b.net_collected_cents, b.currency)} · Reste :{" "}
                {formatMoney(b.remaining_cents, b.currency)}
              </p>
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
              </Link>
            </li>
          ))}
        </ul>
      )}
    </main>
  );
}
