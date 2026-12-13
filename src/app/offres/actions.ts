"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { getCurrentProject } from "@/lib/project";
import { parseCents } from "@/lib/money";

const KINDS = ["programme", "webinaire", "coaching", "pack", "autre"];

function backOffer(code: string): never {
  return redirect(`/offres/nouvelle?erreur=${code}`);
}

function backSale(offerId: string, code: string): never {
  return redirect(`/offres/${offerId}/vendre?erreur=${code}`);
}

function addMonths(iso: string, months: number) {
  const [y, m, d] = iso.split("-").map(Number);
  const first = new Date(Date.UTC(y, m - 1 + months, 1));
  const lastDay = new Date(
    Date.UTC(first.getUTCFullYear(), first.getUTCMonth() + 1, 0)
  ).getUTCDate();
  first.setUTCDate(Math.min(d, lastDay));
  return first.toISOString().slice(0, 10);
}

export async function createOffer(formData: FormData) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    redirect("/login");
  }
  const { current } = await getCurrentProject();
  if (!current) {
    backOffer("1");
  }

  const name = String(formData.get("name") ?? "").trim();
  const kind = String(formData.get("kind") ?? "programme");
  const currency = String(formData.get("currency") ?? "EUR").toUpperCase();
  const priceRaw = String(formData.get("price") ?? "").trim();
  const price = priceRaw === "" ? null : parseCents(priceRaw);
  const n = Number(formData.get("installments") ?? 1);
  if (
    !name ||
    !KINDS.includes(kind) ||
    (priceRaw !== "" && price === null) ||
    !Number.isInteger(n) ||
    n < 1 ||
    n > 12
  ) {
    backOffer("1");
  }

  const { data, error } = await supabase
    .from("trainings")
    .insert({
      workspace_id: current.workspace_id,
      activity_id: current.id,
      name,
      kind,
      currency,
      default_price_cents: price,
      default_installments: n,
      status: "ouverte",
    })
    .select("id")
    .single();
  if (error || !data) {
    backOffer("1");
  }
  revalidatePath("/offres");
  redirect(`/offres/${data.id}`);
}

export async function createSale(offerId: string, formData: FormData) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    redirect("/login");
  }

  const { data: t } = await supabase
    .from("trainings")
    .select("workspace_id, currency")
    .eq("id", offerId)
    .maybeSingle();
  if (!t) {
    redirect("/offres");
  }

  let studentId = String(formData.get("student_id") ?? "");
  const first = String(formData.get("first_name") ?? "").trim();
  const last = String(formData.get("last_name") ?? "").trim();
  const email = String(formData.get("email") ?? "").trim();
  const price = parseCents(String(formData.get("price") ?? ""));
  const n = Number(formData.get("installments"));
  const firstDate = String(formData.get("first_date") ?? "");

  if (
    price === null ||
    price <= 0 ||
    !Number.isInteger(n) ||
    n < 1 ||
    n > 12 ||
    Math.floor(price / n) < 1 ||
    !firstDate ||
    (!studentId && !(first && last))
  ) {
    backSale(offerId, "1");
  }

  if (!studentId) {
    const { data: s, error: se } = await supabase
      .from("students")
      .insert({
        workspace_id: t.workspace_id,
        first_name: first,
        last_name: last,
        email: email || null,
      })
      .select("id")
      .single();
    if (se || !s) {
      backSale(offerId, "1");
    }
    studentId = s.id;
  }

  const { data: enr, error } = await supabase
    .from("enrollments")
    .insert({
      workspace_id: t.workspace_id,
      student_id: studentId,
      training_id: offerId,
      agreed_price_cents: price,
      currency: t.currency,
      status: "confirme",
    })
    .select("id")
    .single();
  if (error || !enr) {
    backSale(offerId, error?.code === "23505" ? "doublon" : "1");
  }

  const { data: old } = await supabase
    .from("installments")
    .select("id")
    .eq("enrollment_id", enr.id);

  const base = Math.floor(price / n);
  const rows = Array.from({ length: n }, (_, i) => ({
    workspace_id: t.workspace_id,
    enrollment_id: enr.id,
    label: n === 1 ? "Paiement" : `Paiement ${i + 1}/${n}`,
    due_date: addMonths(firstDate, i),
    amount_cents: i === n - 1 ? price - base * (n - 1) : base,
  }));
  const { error: ie } = await supabase.from("installments").insert(rows);
  if (ie) {
    backSale(offerId, "1");
  }

  const oldIds = (old ?? []).map((o) => o.id);
  if (oldIds.length > 0) {
    await supabase.from("installments").delete().in("id", oldIds);
  }

  revalidatePath(`/offres/${offerId}`);
  redirect(`/offres/${offerId}`);
}
