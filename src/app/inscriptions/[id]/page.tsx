import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { formatDate, formatMoney } from "@/lib/labels";
import { ENROLLMENT_STATUS } from "@/lib/money";
import {
  addInstallment,
  deleteInstallment,
  splitInstallments,
} from "./actions";

export const dynamic = "force-dynamic";

const field =
  "w-full rounded-lg border border-sand bg-white px-3 py-3 text-base text-brown";

const STATUS: Record<string, string> = {
  a_venir: "À venir",
  partielle: "Partielle",
  payee: "Payée",
  en_retard: "En retard",
  annulee: "Annulée",
};

const BADGE: Record<string, string> = {
  en_retard: "bg-terracotta text-cream",
  payee: "bg-sage text-cream",
  partielle: "bg-sand text-brown",
  a_venir: "bg-sand text-brown",
  annulee: "bg-sand text-brown-soft",
};

const ERREURS: Record<string, string> = {
  "1": "Enregistrement impossible. Vérifiez la date et le montant.",
  "2": "Cette échéance ne peut pas être supprimée (elle a déjà des paiements).",
  "3": "Rien à découper : l'acompte et les paiements couvrent déjà le prix convenu.",
};

export default async function Inscription({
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

  const [{ data: student }, { data: training }, { data: installments }] =
    await Promise.all([
      supabase
        .from("students")
        .select("first_name, last_name")
        .eq("id", b.student_id)
        .maybeSingle(),
      supabase
        .from("trainings")
        .select("id, name")
        .eq("id", b.training_id)
        .maybeSingle(),
      supabase
        .from("installment_status")
        .select("*")
        .eq("enrollment_id", id)
        .order("due_date"),
    ]);

  const cancelled = b.status === "annule";
  const money = (c: number) => formatMoney(c, b.currency);

  return (
    <main className="mx-auto max-w-xl p-4">
      <Link
        href={`/formations/${b.training_id}`}
        className="text-sm text-brown-soft"
      >
        ← {training?.name ?? "Formation"}
      </Link>
      <h1 className="mb-1 mt-2 text-2xl font-semibold">
        {student ? `${student.first_name} ${student.last_name}` : "Élève"}
      </h1>
      <p className="mb-4 text-sm text-brown-soft">
        {ENROLLMENT_STATUS[b.status] ?? b.status}
      </p>

      <dl className="grid gap-3 rounded-xl bg-beige p-4 text-sm">
        <div className="flex justify-between">
          <dt className="text-brown-soft">Prix convenu</dt>
          <dd className="font-medium">{money(b.agreed_price_cents)}</dd>
        </div>
        <div className="flex justify-between">
          <dt className="text-brown-soft">Encaissé (net des remboursements)</dt>
          <dd className="font-medium">{money(b.net_collected_cents)}</dd>
        </div>
        <div className="flex justify-between">
          <dt className="text-brown-soft">Reste à percevoir</dt>
          <dd className="font-medium">{money(b.remaining_cents)}</dd>
        </div>
        {b.overdue_cents > 0 && (
          <div className="flex justify-between text-terracotta-dark">
            <dt>Dont en retard</dt>
            <dd className="font-medium">{money(b.overdue_cents)}</dd>
          </div>
        )}
      </dl>

      {erreur && (
        <p className="mt-4 rounded-lg bg-beige p-3 text-sm text-terracotta-dark">
          {ERREURS[erreur] ?? ERREURS["1"]}
        </p>
      )}

      {!cancelled && b.installments_gap_cents !== 0 && (
        <p className="mt-4 rounded-lg bg-beige p-3 text-sm text-terracotta-dark">
          Attention : le total des échéances est{" "}
          {b.installments_gap_cents > 0 ? "supérieur" : "inférieur"} de{" "}
          {money(Math.abs(b.installments_gap_cents))} au prix convenu.
        </p>
      )}

            {!cancelled && (
        <Link
          href={`/inscriptions/${id}/paiement`}
          className="mt-6 block rounded-lg bg-terracotta px-4 py-3 text-center text-base font-medium text-cream"
        >
          + Enregistrer un paiement
        </Link>
      )}
      <h2 className="mb-3 mt-8 text-lg font-semibold">Échéancier</h2>
      {!installments || installments.length === 0 ? (
        <p className="rounded-xl bg-beige p-6 text-center text-sm text-brown-soft">
          Aucune échéance.
        </p>
      ) : (
        <ul className="grid gap-3">
          {installments.map((i) => (
            <li key={i.installment_id} className="rounded-xl bg-beige p-4">
              <div className="flex items-start justify-between gap-3">
                <p className="font-medium">
                  {i.label || "Échéance"} · {formatDate(i.due_date)}
                </p>
                <span
                  className={`rounded-full px-2 py-0.5 text-xs ${BADGE[i.status] ?? BADGE.a_venir}`}
                >
                  {STATUS[i.status] ?? i.status}
                </span>
              </div>
              <p className="mt-1 text-sm text-brown-soft">
                {money(i.amount_cents)}
                {i.paid_cents > 0 ? ` · payé ${money(i.paid_cents)}` : ""}
                {i.status !== "annulee" && i.remaining_cents > 0
                  ? ` · reste ${money(i.remaining_cents)}`
                  : ""}
              </p>
              {i.paid_cents === 0 && !cancelled && (
                <form
                  action={deleteInstallment.bind(null, id, i.installment_id)}
                  className="mt-2"
                >
                  <button type="submit" className="text-sm text-terracotta-dark">
                    Supprimer
                  </button>
                </form>
              )}
            </li>
          ))}
        </ul>
      )}

      {!cancelled && (
        <>
          <h2 className="mb-3 mt-8 text-lg font-semibold">
            Ajouter une échéance
          </h2>
          <form action={addInstallment.bind(null, id)} className="grid gap-3">
            <label className="grid gap-1 text-sm">
              Libellé
              <input name="label" placeholder="Acompte" className={field} />
            </label>
            <div className="grid grid-cols-2 gap-3">
              <label className="grid gap-1 text-sm">
                Date prévue *
                <input name="due_date" type="date" required className={field} />
              </label>
              <label className="grid gap-1 text-sm">
                Montant ({b.currency}) *
                <input
                  name="amount"
                  required
                  inputMode="decimal"
                  className={field}
                />
              </label>
            </div>
            <button
              type="submit"
              className="rounded-lg border border-terracotta px-4 py-3 text-base font-medium text-terracotta"
            >
              Ajouter
            </button>
          </form>

          <h2 className="mb-1 mt-8 text-lg font-semibold">
            Découper le solde en échéances égales
          </h2>
          <p className="mb-3 text-sm text-brown-soft">
            Répartit le solde restant. L&apos;échéance « Acompte » et les échéances déjà payées sont conservées.
          </p>
          <form action={splitInstallments.bind(null, id)} className="grid gap-3">
            <div className="grid grid-cols-3 gap-3">
              <label className="grid gap-1 text-sm">
                Nombre
                <input
                  name="count"
                  type="number"
                  min="1"
                  max="24"
                  defaultValue="3"
                  required
                  className={field}
                />
              </label>
              <label className="col-span-2 grid gap-1 text-sm">
                Première date *
                <input
                  name="first_date"
                  type="date"
                  required
                  className={field}
                />
              </label>
            </div>
            <label className="grid gap-1 text-sm">
              Espacement (mois)
              <input
                name="months"
                type="number"
                min="1"
                max="12"
                defaultValue="1"
                className={field}
              />
            </label>
            <button
              type="submit"
              className="rounded-lg bg-terracotta px-4 py-3 text-base font-medium text-cream"
            >
              Découper
            </button>
          </form>
        </>
      )}
    </main>
  );
}
