import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

export default async function EleveDetail({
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

  const { data: s } = await supabase
    .from("students")
    .select("*")
    .eq("id", id)
    .maybeSingle();
  if (!s) {
    notFound();
  }

  const rows: [string, string][] = [
    ["E-mail", s.email || "—"],
    ["Téléphone", s.phone || "—"],
    ["Notes", s.notes || "—"],
  ];

  return (
    <main className="mx-auto max-w-xl p-4">
      <Link href="/eleves" className="text-sm text-brown-soft">
        ← Élèves
      </Link>
      <h1 className="mb-4 mt-2 text-2xl font-semibold">
        {s.first_name} {s.last_name}
      </h1>
      <dl className="grid gap-3 rounded-xl bg-beige p-4">
        {rows.map(([label, value]) => (
          <div key={label} className="flex justify-between gap-4 text-sm">
            <dt className="text-brown-soft">{label}</dt>
            <dd className="text-right font-medium">{value}</dd>
          </div>
        ))}
      </dl>
      <p className="mt-4 rounded-xl bg-beige p-4 text-sm text-brown-soft">
        Les inscriptions de cet élève apparaîtront ici à l&apos;étape suivante.
      </p>
    </main>
  );
}
