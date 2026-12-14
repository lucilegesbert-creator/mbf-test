import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { getCurrentProject } from "@/lib/project";
import { formatDate, formatMoney } from "@/lib/labels";
import { createTransfer, deleteTransfer } from "./actions";

export const dynamic = "force-dynamic";

const field =
  "w-full rounded-lg border border-sand bg-white px-3 py-3 text-base text-brown";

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

export default async function Virements({
  searchParams,
}: {
  searchParams: Promise<{ erreur?: string }>;
}) {
  const { erreur } = await searchParams;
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

  const [{ data: treasury }, { data: transfers }] = await Promise.all([
    supabase.from("pro_treasury").select("*"),
    supabase
      .from("transfers")
      .select("id, transferred_on, currency, amount_cents, notes")
      .order("transferred_on", { ascending: false })
      .order("created_at", { ascending: false })
      .limit(50),
  ]);

  const today = new Date().toISOString().slice(0, 10);

  return (
    <main className="mx-auto max-w-2xl p-4">
      <h1 className="text-2xl font-semibold">Virements vers le perso</h1>
      <p className="mb-4 text-sm text-brown-soft">Visible par vous seule</p>

      <section className="mb-6">
        <h2 className="mb-2 text-lg font-semibold">Trésorerie pro</h2>
        {!treasury || treasury.length === 0 ? (
          <p className="rounded-xl bg-beige p-4 text-sm text-brown-soft">
            Aucun mouvement pour le moment.
          </p>
        ) : (
          <div className="grid gap-3">
            {treasury.map((t) => {
              const cur = String(t.currency);
              const m = (c: number) => formatMoney(Number(c), cur);
              return (
                <div key={cur} className="rounded-xl bg-beige p-4">
                  <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-brown-soft">
                    Devise {cur} · tous projets
                  </p>
                  <div className="grid gap-2">
                    <Line label="Net reçu (après frais)" value={m(t.received_cents)} />
                    <Line label="Remboursements" value={m(t.refunded_cents)} />
                    <Line label="Dépenses payées" value={m(t.expenses_paid_cents)} />
                    <Line label="Virements déjà faits" value={m(t.transferred_cents)} />
                    <Line label="Solde du compte pro" value={m(t.balance_cents)} strong />
                    <Line label="Dépenses encore à payer" value={m(t.expenses_unpaid_cents)} />
                    <Line
                      label="Disponible à transférer"
                      value={m(t.available_cents)}
                      strong
                      alert={Number(t.available_cents) < 0}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        )}
        <p className="mt-2 text-xs text-brown-soft">
          Ce chiffre ne tient pas compte des impôts et des charges sociales :
          à provisionner avec votre comptable.
        </p>
      </section>

      <section className="mb-6">
        <h2 className="mb-2 text-lg font-semibold">Nouveau virement</h2>
        {erreur && (
          <p className="mb-3 rounded-lg bg-beige p-3 text-sm text-terracotta-dark">
            Enregistrement impossible. Vérifiez le montant (ex. 500 ou 500,50)
            et la date.
          </p>
        )}
        <form action={createTransfer} className="grid gap-4">
          <div className="grid grid-cols-3 gap-3">
            <label className="col-span-2 grid gap-1 text-sm">
              Montant *
              <input
                name="amount"
                required
                inputMode="decimal"
                placeholder="500"
                className={field}
              />
            </label>
            <label className="grid gap-1 text-sm">
              Devise
              <select name="currency" defaultValue="EUR" className={field}>
                <option>EUR</option>
                <option>CHF</option>
                <option>CAD</option>
                <option>USD</option>
                <option>GBP</option>
              </select>
            </label>
          </div>
          <label className="grid gap-1 text-sm">
            Date *
            <input
              name="transferred_on"
              type="date"
              required
              defaultValue={today}
              className={field}
            />
          </label>
          <label className="grid gap-1 text-sm">
            Note
            <input name="notes" className={field} />
          </label>
          <button
            type="submit"
            className="rounded-lg bg-terracotta px-4 py-3 text-base font-medium text-cream"
          >
            Enregistrer le virement
          </button>
        </form>
      </section>

      <section className="mb-6">
        <h2 className="mb-2 text-lg font-semibold">Virements enregistrés</h2>
        {!transfers || transfers.length === 0 ? (
          <p className="rounded-xl bg-beige p-4 text-sm text-brown-soft">
            Aucun virement pour le moment.
          </p>
        ) : (
          <ul className="grid gap-3">
            {transfers.map((t) => (
              <li key={t.id} className="rounded-xl bg-beige p-4">
                <div className="flex items-start justify-between gap-3">
                  <p className="font-medium">
                    {formatMoney(Number(t.amount_cents), t.currency)}
                  </p>
                  <p className="text-sm text-brown-soft">
                    {formatDate(t.transferred_on)}
                  </p>
                </div>
                {t.notes && (
                  <p className="mt-1 text-sm text-brown-soft">{t.notes}</p>
                )}
                <details className="mt-2">
                  <summary className="cursor-pointer text-sm text-terracotta-dark">
                    Supprimer
                  </summary>
                  <form action={deleteTransfer.bind(null, t.id)} className="mt-2">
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
      </section>
    </main>
  );
}
