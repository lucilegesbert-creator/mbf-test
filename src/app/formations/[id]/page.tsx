import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { TRAINING_STATUS, formatDate } from "@/lib/labels";

export const dynamic = "force-dynamic";

export default async function FormationDetail({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    redirect("/login");
  }

  const { data: t } = await supabase
    .from("trainings")
    .select("*")
    .eq("id", id)
    .maybeSingle();
  if (!t) {
    notFound();
  }

  const rows: [string, string][] = [
    ["Lieu", [t.city, t.country].filter(Boolean).join(", ") || "—"],
    [
      "Dates",
      t.start_date
        ? `${formatDate(t.start_date)}${t.end_date ? " au " + formatDate(t.end_date) : ""}`
        : "—",
    ],
    ["Devise", t.currency],
    ["Capacité", t.capacity ? String(t.capacity) : "—"],
    ["Statut", TRAINING_STATUS[t.status] ?? t.status],
  ];

  return (
    <main className="mx-auto max-w-xl p-4">
      <Link href="/formations" className="text-sm text-brown-soft">
        ← Formations
      </Link>
      <div className="mb-4 mt-2 flex items-start justify-between gap-3">
        <h1 className="text-2xl font-semibold">{t.name}</h1>
        <Link
          href={`/formations/${t.id}/modifier`}
          className="shrink-0 rounded-lg border border-terracotta px-3 py-2 text-sm font-medium text-terracotta"
        >
          Modifier
        </Link>
      </div>
      <dl className="grid gap-3 rounded-xl bg-beige p-4">
        {rows.map(([label, value]) => (
          <div key={label} className="flex justify-between gap-4 text-sm">
            <dt className="text-brown-soft">{label}</dt>
            <dd className="text-right font-medium">{value}</dd>
          </div>
        ))}
      </dl>
    </main>
  );
}
