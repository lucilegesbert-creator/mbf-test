import Link from "next/link";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { getCurrentProject } from "@/lib/project";
import { TRAINING_STATUS, formatDate } from "@/lib/labels";

export const dynamic = "force-dynamic";

export default async function Formations() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    redirect("/login");
  }

  const { current } = await getCurrentProject();

  const { data: trainings } = await supabase
    .from("trainings")
    .select("id, name, city, country, start_date, end_date, currency, capacity, status")
    .eq("activity_id", current?.id ?? "")
    .order("start_date", { ascending: false, nullsFirst: true });

  return (
    <main className="mx-auto max-w-2xl p-4">
      <div className="mb-4 flex items-center justify-between">
        <h1 className="text-2xl font-semibold">Formations</h1>
        <Link
          href="/formations/nouvelle"
          className="rounded-lg bg-terracotta px-4 py-2 text-sm font-medium text-cream"
        >
          + Nouvelle
        </Link>
      </div>

      {!trainings || trainings.length === 0 ? (
        <p className="rounded-xl bg-beige p-6 text-center text-sm text-brown-soft">
          Aucune formation pour le moment.
        </p>
      ) : (
        <ul className="grid gap-3">
          {trainings.map((t) => (
            <li key={t.id}>
              <Link
                href={`/formations/${t.id}`}
                className="block rounded-xl bg-beige p-4"
              >
                <div className="flex items-start justify-between gap-3">
                  <p className="font-medium">{t.name}</p>
                  <span className="rounded-full bg-sage px-2 py-0.5 text-xs text-cream">
                    {TRAINING_STATUS[t.status] ?? t.status}
                  </span>
                </div>
                <p className="mt-1 text-sm text-brown-soft">
                  {[t.city, t.country].filter(Boolean).join(", ")}
                  {t.start_date ? ` · ${formatDate(t.start_date)}` : ""}
                  {` · ${t.currency}`}
                </p>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </main>
  );
}
