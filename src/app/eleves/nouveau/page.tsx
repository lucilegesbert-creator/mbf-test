import Link from "next/link";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { createStudent } from "../actions";

export const dynamic = "force-dynamic";

const field =
  "w-full rounded-lg border border-sand bg-white px-3 py-3 text-base text-brown";

export default async function NouvelEleve({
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
      <Link href="/eleves" className="text-sm text-brown-soft">
        ← Élèves
      </Link>
      <h1 className="mb-4 mt-2 text-2xl font-semibold">Nouvel élève</h1>

      {erreur && (
        <p className="mb-4 rounded-lg bg-beige p-3 text-sm text-terracotta-dark">
          Enregistrement impossible. Vérifiez le nom et le prénom.
        </p>
      )}

      <form action={createStudent} className="grid gap-4">
        <div className="grid grid-cols-2 gap-3">
          <label className="grid gap-1 text-sm">
            Prénom *
            <input name="first_name" required className={field} />
          </label>
          <label className="grid gap-1 text-sm">
            Nom *
            <input name="last_name" required className={field} />
          </label>
        </div>
        <label className="grid gap-1 text-sm">
          E-mail
          <input name="email" type="email" className={field} />
        </label>
        <label className="grid gap-1 text-sm">
          Téléphone
          <input name="phone" type="tel" className={field} />
        </label>
        <label className="grid gap-1 text-sm">
          Notes
          <textarea name="notes" rows={3} className={field} />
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
