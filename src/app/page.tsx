import Link from "next/link";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { getCurrentProject } from "@/lib/project";
import { formatDate, formatMoney } from "@/lib/labels";
import { signOut } from "./actions";

export const dynamic = "force-dynamic";

const KEYS = [
  "sold_cents",
  "potential_cents",
  "collected_gross_cents",
  "fee_stripe_cents",
  "fee_other_cents",
  "net_received_cents",
  "remaining_cents",
  "overdue_cents",
  "expenses_committed_cents",
  "expenses_paid_cents",
];

const KIND: Record<string, string> = {
  paiement: "Paiement",
  remboursement: "Remboursement",
  depense: "Dépense",
};

function Line({
  label,
  value,
  strong,
  alert,
}: {
  label: string;
  value: string;
  strong?: boolean;
  alert?: boolean;
}) {
  return (
    <div
      className={`flex justify-between gap-4 text-sm ${alert ? "text-terracotta-dark" : ""}`}
    >
      <span className={alert ? "" : "text-brown-soft"}>{label}</span>
      <span className={strong ? "font-semibold" : "font-medium"}>{value}</span>
    </div>
  );
}

function Block({
  title,
  children,
}: {
  title: string;
  children: React.ReactNode;
}) {
  return (
    <div className="rounded-xl bg-beige p-4">
      <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-brown-soft">
        {title}
      </p>
      <div className="grid gap-2">{children}</div>
    </div>
  );
}

export default async function Accueil({
  searchParams,
}: {
  searchParams: Promise<{ annee?: string }>;
}) {
  const { annee } = await searchParams;
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    redirect("/login");
  }

  const { current } = await getCurrentProject();
  const activityId = current?.id ?? "";
  const isKa = current?.slug === "ka-francophone";

  const thisYear = new Date().getFullYear();
  const year = Number(annee) || thisYear;

  const [
    { data: trainings },
    { data: results },
    { data: annualAll },
    { data: late },
    { data: lateExp },
    { data: ops },
  ] = await Promise.all([
    supabase.from("trainings").select("id").eq("activity_id", activityId),
    supabase.from("training_results").select("*"),
    supabase.from("annual_results").select("*").eq("activity_id", activityId),
    supabase
      .from("late_installments")
      .select(
        "installment_id, enrollment_id, training_id, first_name, last_name, remaining_cents, currency, days_late, training_name"
      )
      .order("days_late", { ascending: false })
      .limit(50),
    supabase
      .from("expense_status")
      .select("currency, amount_cents")
      .eq("status", "en_retard")
      .eq("activity_id", activityId),
    supabase
      .from("operations")
      .select("record_id, kind, op_date, amount_cents, currency, label, training_name")
      .eq("activity_id", activityId)
      .order("op_date", { ascending: false })
      .limit(8),
  ]);

  const trainingIds = new Set((trainings ?? []).map((t) => String(t.id)));
  const projResults = (results ?? []).filter((r) =>
    trainingIds.has(String(r.training_id))
  );
  const projLate = (late ?? [])
    .filter((l) => trainingIds.has(String(l.training_id)))
    .slice(0, 5);

  const totals = new Map<string, Record<string, number>>();
  for (const r of projResults) {
    const cur = String(r.currency);
    const t =
      totals.get(cur) ?? Object.fromEntries(KEYS.map((k) => [k, 0]));
    for (const k of KEYS) t[k] += Number(r[k] ?? 0);
    totals.set(cur, t);
  }

  const years = Array.from(
    new Set([thisYear, ...(annualAll ?? []).map((a) => Number(a.year))])
  ).sort((a, b) => b - a);
  const annual = (annualAll ?? []).filter((a) => Number(a.year) === year);

  const lateExpByCur = new
