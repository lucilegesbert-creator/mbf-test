import Link from "next/link";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { createPersonalExpense } from "../../actions";

export const dynamic = "force-dynamic";

const field =
  "w-full rounded-lg border border-sand bg-white px-3 py-3 text-base text-brown";

export default async function NouvelleDepensePerso({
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

  const { data: categories } = await supabase
    .from("personal_expense_categories")
    .select("id, label")
    .eq("is_active", true)
    .order("sort_order");

  const today = new Date().toISOString().slice(0, 10);

  return (
    <main className="mx-auto max-w-xl p-4">
      <Link href="/perso/depenses" className="text-sm text-brown-soft">
        ← Dépenses perso
      </Link>
      <h1 className="mb-4 mt-2 text-2xl font-semibold">Nouvelle dépense perso</h1>

      {erreur && (
        <p className="mb-4 rounded-lg bg-beige p-3 text-sm text-terracotta-dark">
          Enregistrement impossible. Vérifiez le montant (ex. 45 ou 45,50) et
          la catégorie.
        </p>
      )}

      <form action={createPersonalExpense} className="grid gap-5">
        <div className="grid grid-cols-3 gap-3">
          <label className="col-span-2 grid gap-1 text-sm">
            Montant *
            <input
              name="amount"
              required
              autoFocus
              inputMode="decimal"
              placeholder="45"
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
          Date *
          <input
            name="spent_on"
            type="date"
            required
            defaultValue={today}
            className={field}
          />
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
