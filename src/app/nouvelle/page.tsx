import Link from "next/link";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { getCurrentProject } from "@/lib/project";

export const dynamic = "force-dynamic";

export default async function Nouvelle() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    redirect("/login");
  }
  const { current } = await getCurrentProject();
  const isKa = current?.slug === "ka-francophone";

  return (
    <main className="mx-auto max-w-xl p-4">
      <h1 className="mb-1 text-2xl font-semibold">Nouvelle opération</h1>
      <p className="mb-6 text-sm text-brown-soft">{current?.name}</p>
      <div className="grid gap-4">
        {isKa && (
          <Link
            href="/recette"
            className="rounded-2xl bg-sage px-6 py-10 text-center text-2xl font-semibold text-cream"
          >
            Recette
            <span className="mt-1 block text-sm font-normal">
              Un paiement reçu d&apos;un élève
            </span>
          </Link>
        )}
        <Link
          href="/depenses/nouvelle"
          className="rounded-2xl bg-terracotta px-6 py-10 text-center text-2xl font-semibold text-cream"
        >
          Dépense
          <span className="mt-1 block text-sm font-normal">
            Salle, transport, abonnements…
          </span>
        </Link>
      </div>
    </main>
  );
}
