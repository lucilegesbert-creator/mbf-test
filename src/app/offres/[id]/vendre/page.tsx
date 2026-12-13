import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { createSale } from "../../actions";

export const dynamic = "force-dynamic";

const field =
  "w-full rounded-lg border border-sand bg-white px-3 py-3 text-base text-brown";

export default async function Vendre({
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

  const { data: o } = await supabase
    .from("trainings")
    .select("id, name, currency, default_price_cents, default_installments")
    .eq("id", id)
    .maybeSingle();
  if (!o) {
    notFound();
  }

  const { data: students } = await supabase
    .from("students")
    .select("id, first_name, last_name")
    .order("last_name")
    .order("first_name");

  const today = new Date().toISOString().slice(0, 10);
  const price =
    o.default_price_cents !== null ? String(Number(o.default_price_cents) / 100) : "";

  return (
    <main className="mx-auto max-w-xl p-4">
      <Link href={`/offres/${id}`} className="text-sm text-brown-soft">
        ← {o.name}
      </Link>
      <h1 className="mb-4 mt-2 text-2xl font-semibold">Nouvelle vente</h1>

      {erreur && (
        <p className="mb-4 rounded-lg bg-beige p-3 text-sm text-terracotta-dark">
          {erreur === "doublon"
            ? "Ce client a déjà acheté cette offre."
            : "Enregistrement impossible. Vérifiez le client (existant, ou prénom et nom), le prix et le nombre de paiements."}
        </p>
      )}

      <form action={createSale.bind(null, id)} className="grid gap-4">
        <label className="grid gap-1 text-sm">
          Client existant
          <select name="student_id" defaultValue="" className={field}>
            <option value="">Nouveau client (à remplir ci-dessous)</option>
            {(students ?? []).map((s) => (
              <option key={s.id} value={s.id}>
                {s.last_name} {s.first_name}
              </option>
            ))}
          </select>
        </label>

        <fieldset className="grid gap-3 rounded-xl bg-beige p-4">
          <legend className="px-1 text-sm">Nouveau client</legend>
          <div className="grid grid-cols-2 gap-3">
            <label className="grid gap-1 text-sm">
              Prénom
              <input name="first_name" className={field} />
            </label>
            <label className="grid gap-1 text-sm">
              Nom
              <input name="last_name" className={field} />
            </label>
          </div>
          <label className="grid gap-1 text-sm">
            E-mail
            <input name="email" type="email" className={field} />
          </label>
        </fieldset>

        <label className="grid gap-1 text-sm">
          Prix convenu ({o.currency}) *
          <input
            name="price"
            required
            inputMode="decimal"
            defaultValue={price}
            className={field}
          />
        </label>
        <div className="grid grid-cols-2 gap-3">
          <label className="grid gap-1 text-sm">
            Paiement en combien de fois ?
            <input
              name="installments"
              type="number"
              min="1"
              max="12"
              defaultValue={o.default_installments}
              required
              className={field}
            />
          </label>
          <label className="grid gap-1 text-sm">
            Date du 1er paiement
            <input
              name="first_date"
              type="date"
              defaultValue={today}
              required
              className={field}
            />
          </label>
        </div>
        <p className="text-xs text-brown-soft">
          Les paiements suivants sont prévus chaque mois. Vous les enregistrerez
          à mesure qu&apos;ils arrivent, depuis l&apos;échéancier du client.
        </p>
        <button
          type="submit"
          className="rounded-lg bg-terracotta px-4 py-3 text-base font-medium text-cream"
        >
          Enregistrer la vente
        </button>
      </form>
    </main>
  );
}
