import Link from "next/link";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { getCurrentProject } from "@/lib/project";
import { createSubscription } from "../actions";

export const dynamic = "force-dynamic";

const field =
  "w-full rounded-lg border border-sand bg-white px-3 py-3 text-base text-brown";

export default async function NouvelAbonnement({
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
  const { current } = await getCurrentProject();

  const { data: categories } = await supabase
    .from("expense_categories")
    .select("id, label")
    .eq("is_active", true)
    .eq("activity_id", current?.id ?? "")
    .order("sort_order");

  const today = new Date().toISOString().slice(0, 10);

  return (
    <main className="mx-auto max-w-xl p-4">
      <Link href="/abonnements" className="text-sm text-brown-soft">
        ← Abonnements
      </Link>
      <h1 className="mt-2 text-2xl font-semibold">Nouvel abonnement</h1>
      <p className="mb-4 text-sm text-brown-soft">{current?.name}</p>

      {erreur && (
        <p className="mb-4 rounded-lg bg-beige p-3 text-sm text-terracotta-dark">
          Enregistrement impossible. Vérifiez le fournisseur, le montant (ex. 27
          ou 27,90), la catégorie et la date.
        </p>
      )}

      <form action={createSubscription} className="grid gap-5">
        <label className="grid gap-1 text-sm">
          Fournisseur *
          <input
            name="vendor"
            required
            placeholder="Systeme.io"
            className={field}
          />
        </label>

        <div className="grid grid-cols-3 gap-3">
          <label className="col-span-2 grid gap-1 text-sm">
            Montant *
            <input
              name="amount"
              required
              inputMode="decimal"
              placeholder="27"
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

        <fieldset className="grid gap-2">
          <legend className="mb-1 text-sm">Rythme</legend>
          <div className="flex gap-2">
            <label className="flex-1">
              <input
                type="radio"
                name="period"
                value="mensuel"
                defaultChecked
                className="peer sr-only"
              />
              <span className="block cursor-pointer rounded-lg border border-sand bg-white px-4 py-3 text-center text-sm peer-checked:border-terracotta peer-checked:bg-terracotta peer-checked:text-cream">
                Chaque mois
              </span>
            </label>
            <label className="flex-1">
              <input
                type="radio"
                name="period"
                value="annuel"
                className="peer sr-only"
              />
              <span className="block cursor-pointer rounded-lg border border-sand bg-white px-4 py-3 text-center text-sm peer-checked:border-terracotta peer-checked:bg-terracotta peer-checked:text-cream">
                Chaque année
              </span>
            </label>
          </div>
        </fieldset>

        <fieldset className="grid gap-2">
          <legend className="mb-1 text-sm">Catégorie *</legend>
          <div className="flex flex-wrap gap-2">
            {(categories ?? []).map((c) => (
              <label key={c.id}>
                <input
                  type="radio"
                  name="category_id"
                  value={c.id}
                  required
                  className="peer sr-only"
                />
                <span className="inline-block cursor-pointer rounded-full border border-sand bg-white px-4 py-2 text-sm peer-checked:border-terracotta peer-checked:bg-terracotta peer-checked:text-cream">
                  {c.label}
                </span>
              </label>
            ))}
          </div>
        </fieldset>

        <label className="grid gap-1 text-sm">
          Date du prochain prélèvement *
          <input
            name="next_date"
            type="date"
            required
            defaultValue={today}
            className={field}
          />
          <span className="text-xs text-brown-soft">
            Si cette date est aujourd&apos;hui ou passée, la dépense est créée
            tout de suite, une fois par échéance manquée.
          </span>
        </label>

        <label className="grid gap-1 text-sm">
          Note
          <textarea name="notes" rows={2} className={field} />
        </label>

        <button
          type="submit"
          className="rounded-lg bg-terracotta px-4 py-3 text-base font-medium text-cream"
        >
          Enregistrer
        </button>
      </form>
    </main>
  );
}
