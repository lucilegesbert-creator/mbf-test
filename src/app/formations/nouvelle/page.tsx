import Link from "next/link";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { createTraining } from "../actions";

export const dynamic = "force-dynamic";

const field =
  "w-full rounded-lg border border-sand bg-white px-3 py-3 text-base text-brown";

export default async function NouvelleFormation({
  searchParams,
}: {
  searchParams: Promise<{ erreur?: string }>;
}) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    redirect("/login");
  }
  const { erreur } = await searchParams;

  return (
    <main className="mx-auto max-w-xl p-4">
      <Link href="/formations" className="text-sm text-brown-soft">
        ← Formations
      </Link>
      <h1 className="mb-4 mt-2 text-2xl font-semibold">Nouvelle formation</h1>

      {erreur && (
        <p className="mb-4 rounded-lg bg-beige p-3 text-sm text-terracotta-dark">
          Enregistrement impossible. Vérifiez le nom, et que la date de fin ne
          précède pas la date de début.
        </p>
      )}

      <form action={createTraining} className="grid gap-4">
        <label className="grid gap-1 text-sm">
          Nom *
          <input name="name" required className={field} />
        </label>
        <div className="grid grid-cols-2 gap-3">
          <label className="grid gap-1 text-sm">
            Ville
            <input name="city" className={field} />
          </label>
          <label className="grid gap-1 text-sm">
            Pays
            <input name="country" className={field} />
          </label>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <label className="grid gap-1 text-sm">
            Début
            <input name="start_date" type="date" className={field} />
          </label>
          <label className="grid gap-1 text-sm">
            Fin
            <input name="end_date" type="date" className={field} />
          </label>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <label className="grid gap-1 text-sm">
            Devise *
            <select name="currency" defaultValue="EUR" className={field}>
              <option>EUR</option>
              <option>CHF</option>
              <option>CAD</option>
              <option>USD</option>
              <option>GBP</option>
            </select>
          </label>
          <label className="grid gap-1 text-sm">
            Capacité
            <input name="capacity" type="number" min="1" className={field} />
          </label>
        </div>
        <label className="grid gap-1 text-sm">
          Statut
          <select name="status" defaultValue="brouillon" className={field}>
            <option value="brouillon">Brouillon</option>
            <option value="ouverte">Ouverte</option>
            <option value="complete">Complète</option>
            <option value="terminee">Terminée</option>
            <option value="annulee">Annulée</option>
          </select>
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
