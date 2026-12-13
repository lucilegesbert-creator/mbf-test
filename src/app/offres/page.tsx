import Link from "next/link";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { getCurrentProject } from "@/lib/project";
import { formatMoney } from "@/lib/labels";
import { KIND_LABEL } from "@/lib/offers";

export const dynamic = "force-dynamic";

export default async function Offres() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    redirect("/login");
  }
  const { current } = await getCurrentProject();

  const { data: offers } = await supabase
    .from("trainings")
    .select("id, name, kind, currency, default_price_cents, default_installments")
    .eq("activity_id", current?.id ?? "")
    .order("created_at", { ascending: false });

  return (
    <main className="mx-auto max-w-2xl p-4">
      <div className="mb-1 flex items-center justify-between">
        <h1 className="text-2xl font-semibold">Offres</h1>
        <Link
          href="/offres/nouvelle"
          className="rounded-lg bg-terracotta px-4 py-2 text-sm font-medium text-cream"
        >
          + Nouvelle
        </Link>
      </div>
      <p className="mb-4 text-sm text-brown-soft">{current?.name}</p>

      {!offers || offers.length === 0 ? (
        <p className="rounded-xl bg-beige p-6 text-center text-sm text-brown-soft">
          Aucune offre pour le moment.
        </p>
      ) : (
        <ul className="grid gap-3">
          {offers.map((o) => (
            <li key={o.id}>
              <Link href={`/offres/${o.id}`} className="block rounded-xl bg-beige p-4">
                <div className="flex items-start justify-between gap-3">
                  <p className="font-medium">{o.name}</p>
                  <span className="rounded-full bg-sand px-2 py-0.5 text-xs">
                    {KIND_LABEL[o.kind] ?? o.kind}
                  </span>
                </div>
                <p className="mt-1 text-sm text-brown-soft">
                  {o.default_price_cents !== null
                    ? formatMoney(Number(o.default_price_cents), o.currency)
                    : "Prix libre"}
                  {` · en ${o.default_installments} fois`}
                </p>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </main>
  );
}
