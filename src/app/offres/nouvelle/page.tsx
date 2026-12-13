import Link from "next/link";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { getCurrentProject } from "@/lib/project";
import { createOffer } from "../actions";

export const dynamic = "force-dynamic";

const field =
  "w-full rounded-lg border border-sand bg-white px-3 py-3 text-base text-brown";

export default async function NouvelleOffre({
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

  return (
    <main className="mx-auto max-w-xl p-4">
      <Link href="/offres" className="text-sm text-brown-soft">
        ← Offres
      </Link>
      <h1 className="mt-2 text-2xl font-semibold">Nouvelle offre</h1>
      <p className="mb-4 text-sm text-brown-soft">{current?.name}</p>

      {erreur && (
        <p className="mb-4 rounded-lg bg-beige p-3 text-sm text-terracotta-dark">
          Enregistrement impossible. Vérifiez le nom et le prix (ex. 497 ou
          497,50).
        </p>
      )}

      <form action={createOffer} className="grid gap-4">
        <label className="grid gap-1 text-sm">
          Nom *
          <input name="name" required className={field} />
        </label>
        <label className="grid gap-1 text-sm">
          Type
          <select name="kind" defaultValue="programme" className={field}>
            <option value="programme">Programme</option>
            <option value="webinaire">Webinaire</option>
            <option value="coaching">Coaching</option>
            <option value="pack">Pack</option>
            <option value="autre">Autre</option>
          </select>
        </label>
        <div className="grid grid-cols-3 gap-3">
          <label className="col-span-2 grid gap-1 text-sm">
            Prix par défaut
            <input
              name="price"
              inputMode="decimal"
              placeholder="497"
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
          Paiement en combien de fois par défaut ?
          <input
            name="installments"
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
          Créer l&apos;offre
        </button>
      </form>
    </main>
  );
}
