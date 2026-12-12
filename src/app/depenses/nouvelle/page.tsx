import Link from "next/link";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { getCurrentProject } from "@/lib/project";
import { createExpense } from "../actions";

export const dynamic = "force-dynamic";

const field =
  "w-full rounded-lg border border-sand bg-white px-3 py-3 text-base text-brown";

export default async function NouvelleDepense({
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
  const activityId = current?.id ?? "";

  const [{ data: categories }, { data: trainings }, { data: last }] =
    await Promise.all([
      supabase
        .from("expense_categories")
        .select("id, label")
        .eq("is_active", true)
        .eq("activity_id", activityId)
        .order("sort_order"),
      supabase
        .from("trainings")
        .select("id, name, start_date")
        .eq("activity_id", activityId)
        .order("start_date", { ascending: false, nullsFirst: true }),
      supabase
        .from("expenses")
        .select("training_id")
        .eq("activity_id", activityId)
        .not("training_id", "is", null)
        .order("created_at", { ascending: false })
        .limit(1)
        .maybeSingle(),
    ]);

  const today = new Date().toISOString().slice(0, 10);

  return (
    <main className="mx-auto max-w-xl p-4">
      <Link href="/depenses" className="text-sm text-brown-soft">
        ← Dépenses
      </Link>
      <h1 className="mt-2 text-2xl font-semibold">Nouvelle dépense</h1>
      <p className="mb-4 text-sm text-brown-soft">{current?.name}</p>

      {erreur && (
        <p className="mb-4 rounded-lg bg-beige p-3 text-sm text-terracotta-dark">
          Enregistrement impossible. Vérifiez le montant (ex. 120 ou 120,50) et
          la catégorie.
        </p>
      )}

      <form action={createExpense} className="grid gap-5">
        <div className="grid grid-cols-3 gap-3">
          <label className="col-span-2 grid gap-1 text-sm">
            Montant *
            <input
              name="amount"
              required
              autoFocus
              inputMode="decimal"
              placeholder="120"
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

        {(trainings ?? []).length > 0 && (
          <label className="grid gap-1 text-sm">
            Formation
            <select
              name="training_id"
              defaultValue={last?.training_id ?? ""}
              className={field}
            >
              <option value="">Aucune (dépense générale)</option>
              {(trainings ?? []).map((t) => (
                <option key={t.id} value={t.id}>
                  {t.name}
                </option>
              ))}
            </select>
          </label>
        )}

        <fieldset className="grid gap-2">
          <legend className="mb-1 text-sm">Paiement</legend>
          <div className="flex gap-2">
            <label className="flex-1">
              <input
                type="radio"
                name="state"
                value="payee"
                defaultChecked
                className="peer sr-only"
              />
              <span className="block cursor-pointer rounded-lg border border-sand bg-white px-4 py-3 text-center text-sm peer-checked:border-sage peer-checked:bg-sage peer-checked:text-cream">
                Déjà payée
              </span>
            </label>
            <label className="flex-1">
              <input
                type="radio"
                name="state"
                value="a_payer"
                className="peer sr-only"
              />
              <span className="block cursor-pointer rounded-lg border border-sand bg-white px-4 py-3 text-center text-sm peer-checked:border-terracotta peer-checked:bg-terracotta peer-checked:text-cream">
                À payer
              </span>
            </label>
          </div>
        </fieldset>

        <div className="grid grid-cols-2 gap-3">
          <label className="grid gap-1 text-sm">
            Date de la dépense *
            <input
              name="incurred_on"
              type="date"
              required
              defaultValue={today}
              className={field}
            />
          </label>
          <label className="grid gap-1 text-sm">
            Date de paiement (si payée)
            <input
              name="paid_at"
              type="date"
              defaultValue={today}
              className={field}
            />
          </label>
        </div>
        <label className="grid gap-1 text-sm">
          Échéance (si à payer)
          <input name="due_date" type="date" className={field} />
        </label>

        <label className="grid gap-1 text-sm">
          Dont déjà payé (si paiement en 2 fois)
          <input
            name="paid_part"
            inputMode="decimal"
            placeholder="200"
            className={field}
          />
          <span className="text-xs text-brown-soft">
            À utiliser avec « À payer » : le montant ci-dessus est le total, le
            reste sera à payer à l&apos;échéance.
          </span>
        </label>

        <label className="grid gap-1 text-sm">
          Fournisseur
          <input name="vendor" className={field} />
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
