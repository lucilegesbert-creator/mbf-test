import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { formatDate, formatMoney } from "@/lib/labels";
import { createPayment } from "./actions";

export const dynamic = "force-dynamic";

const field =
  "w-full rounded-lg border border-sand bg-white px-3 py-3 text-base text-brown";

const METHOD: Record<string, string> = {
  virement: "Virement bancaire",
  stripe: "Stripe",
  especes: "Espèces",
  autre: "Autre moyen",
};

const ERREURS: Record<string, string> = {
  "1": "Enregistrement impossible. Vérifiez le montant (ex. 600 ou 600,50), la date et les frais.",
  depasse:
    "Ce montant dépasse le reste dû sur l'échéancier. Ajustez ou ajoutez une échéance, puis réessayez.",
  annule: "Cette inscription est annulée : aucun paiement ne peut y être ajouté.",
};

export default async function Paiement({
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

  const { data: b } = await supabase
    .from("enrollment_balances")
    .select("*")
    .eq("enrollment_id", id)
    .maybeSingle();
  if (!b) {
    notFound();
  }

  const [{ data: student }, { data: payments }] = await Promise.all([
    supabase
      .from("students")
      .select("first_name, last_name")
      .eq("id", b.student_id)
      .maybeSingle(),
    supabase
      .from("payments")
      .select("id, paid_at, method, gross_cents, fee_cents, net_cents, currency, reference")
      .eq("enrollment_id", id)
      .order("paid_at", { ascending: false })
      .order("created_at", { ascending: false }),
  ]);

  const money = (c: number, cur = b.currency) => formatMoney(c, cur);
  const today = new Date().toISOString().slice(0, 10);

  return (
    <main className="mx-auto max-w-xl p-4">
      <Link href={`/inscriptions/${id}`} className="text-sm text-brown-soft">
        ← Échéancier
      </Link>
      <h1 className="mb-1 mt-2 text-2xl font-semibold">Enregistrer un paiement</h1>
      <p className="mb-4 text-sm text-brown-soft">
        {student ? `${student.first_name} ${student.last_name}` : "Élève"} · reste
        à percevoir {money(b.remaining_cents)}
      </p>

      {erreur && (
        <p className="mb-4 rounded-lg bg-beige p-3 text-sm text-terracotta-dark">
          {ERREURS[erreur] ?? ERREURS["1"]}
        </p>
      )}

      <form action={createPayment.bind(null, id)} className="grid gap-4">
        <label className="grid gap-1 text-sm">
          Montant reçu ({b.currency}) *
          <input
            name="amount"
            required
            inputMode="decimal"
            placeholder="600"
            className={field}
          />
        </label>
        <label className="grid gap-1 text-sm">
          Moyen de paiement
          <select name="method" defaultValue="virement" className={field}>
            <option value="virement">Virement bancaire</option>
            <option value="stripe">Stripe</option>
            <option value="especes">Espèces</option>
            <option value="autre">Autre moyen</option>
          </select>
        </label>
        <div className="grid grid-cols-2 gap-3">
          <label className="grid gap-1 text-sm">
            Date *
            <input
              name="paid_at"
              type="date"
              required
              defaultValue={today}
              className={field}
            />
          </label>
          <label className="grid gap-1 text-sm">
            Frais ({b.currency})
            <input
              name="fee"
              inputMode="decimal"
              placeholder="0"
              className={field}
            />
          </label>
        </div>
        <label className="grid gap-1 text-sm">
          Référence
          <input name="reference" className={field} />
        </label>
        <button
          type="submit"
          className="rounded-lg bg-terracotta px-4 py-3 text-base font-medium text-cream"
        >
          Enregistrer le paiement
        </button>
      </form>

      <h2 className="mb-3 mt-8 text-lg font-semibold">Paiements enregistrés</h2>
      {!payments || payments.length === 0 ? (
        <p className="rounded-xl bg-beige p-6 text-center text-sm text-brown-soft">
          Aucun paiement pour le moment.
        </p>
      ) : (
        <ul className="grid gap-3">
          {payments.map((p) => (
            <li key={p.id} className="rounded-xl bg-beige p-4">
              <div className="flex items-start justify-between gap-3">
                <p className="font-medium">
                  {money(p.gross_cents, p.currency)} · {formatDate(p.paid_at)}
                </p>
                <span className="rounded-full bg-sage px-2 py-0.5 text-xs text-cream">
                  {METHOD[p.method] ?? p.method}
                </span>
              </div>
              <p className="mt-1 text-sm text-brown-soft">
                {p.fee_cents > 0
                  ? `Frais ${money(p.fee_cents, p.currency)} · net ${money(p.net_cents, p.currency)}`
                  : "Sans frais"}
                {p.reference ? ` · réf. ${p.reference}` : ""}
              </p>
            </li>
          ))}
        </ul>
      )}
    </main>
  );
}
