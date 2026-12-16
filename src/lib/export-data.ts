import type { createClient } from "@/lib/supabase/server";
import { formatDate, TRAINING_STATUS } from "@/lib/labels";
import { KIND_LABEL } from "@/lib/offers";
import { ENROLLMENT_STATUS } from "@/lib/money";
import { euros, type Cell } from "@/lib/csv";

type Db = Awaited<ReturnType<typeof createClient>>;
type Row = Record<string, any>;
type Out = { filename: string; headers: string[]; rows: Cell[][] };
type MaybeOut = Out | null;

const INST: Record<string, string> = {
  a_venir: "À venir",
  partielle: "Partielle",
  payee: "Payée",
  en_retard: "En retard",
  annulee: "Annulée",
};
const EXP: Record<string, string> = {
  payee: "Payée",
  a_payer: "À payer",
  en_retard: "En retard",
};
const METHOD: Record<string, string> = {
  virement: "Virement bancaire",
  stripe: "Stripe",
  especes: "Espèces",
  autre: "Autre moyen",
};

async function all(
  db: Db,
  table: string,
  select: string,
  orders: string[]
): Promise<Row[]> {
  const out: Row[] = [];
  for (let from = 0; ; from += 1000) {
    let q: any = db.from(table).select(select);
    for (const o of orders) q = q.order(o);
    const { data, error } = await q.range(from, from + 999);
    if (error) throw new Error(error.message);
    const page = (data ?? []) as Row[];
    out.push(...page);
    if (page.length < 1000) break;
  }
  return out;
}

async function refs(db: Db) {
  const [acts, trs, studs, enrs] = await Promise.all([
    all(db, "activities", "id, name", ["id"]),
    all(db, "trainings", "id, name, activity_id", ["id"]),
    all(db, "students", "id, first_name, last_name", ["id"]),
    all(db, "enrollments", "id, student_id, training_id", ["id"]),
  ]);
  return {
    act: new Map<string, string>(acts.map((a) => [a.id, a.name])),
    tr: new Map<string, Row>(trs.map((t) => [t.id, t])),
    st: new Map<string, Row>(studs.map((s) => [s.id, s])),
    en: new Map<string, Row>(enrs.map((e) => [e.id, e])),
  };
}
type Refs = Awaited<ReturnType<typeof refs>>;

const WHO = ["Projet", "Formation / offre", "Nom", "Prénom"];

function who(r: Refs, enrollmentId: string): Cell[] {
  const e = r.en.get(enrollmentId);
  const t = e ? r.tr.get(e.training_id) : undefined;
  const s = e ? r.st.get(e.student_id) : undefined;
  return [
    t ? (r.act.get(t.activity_id) ?? "") : "",
    t?.name ?? "",
    s?.last_name ?? "",
    s?.first_name ?? "",
  ];
}

export async function buildExport(
  kind: string,
  db: Db,
  isOwner: boolean
): Promise<MaybeOut> {
  const stamp = new Date().toISOString().slice(0, 10);
  const file = (n: string) => `mbf-${n}-${stamp}.csv`;

  switch (kind) {
    case "formations": {
      const r = await refs(db);
      const rows = await all(
        db,
        "trainings",
        "activity_id, name, kind, city, country, start_date, end_date, currency, capacity, status, default_price_cents, default_installments",
        ["created_at", "id"]
      );
      return {
        filename: file("formations"),
        headers: [
          "Projet", "Nom", "Type", "Ville", "Pays", "Début", "Fin", "Devise",
          "Capacité", "Statut", "Prix par défaut", "Paiements par défaut",
        ],
        rows: rows.map((t) => [
          r.act.get(t.activity_id) ?? "",
          t.name,
          KIND_LABEL[t.kind] ?? t.kind,
          t.city,
          t.country,
          formatDate(t.start_date),
          formatDate(t.end_date),
          t.currency,
          t.capacity,
          TRAINING_STATUS[t.status] ?? t.status,
          euros(t.default_price_cents),
          t.default_installments,
        ]),
      };
    }

    case "eleves": {
      const rows = await all(
        db,
        "students",
        "first_name, last_name, email, phone, notes, created_at",
        ["last_name", "first_name", "id"]
      );
      return {
        filename: file("eleves"),
        headers: ["Nom", "Prénom", "E-mail", "Téléphone", "Notes", "Créé le"],
        rows: rows.map((s) => [
          s.last_name, s.first_name, s.email, s.phone, s.notes,
          formatDate(String(s.created_at).slice(0, 10)),
        ]),
      };
    }

    case "inscriptions": {
      const r = await refs(db);
      const rows = await all(
        db,
        "enrollment_balances",
        "enrollment_id, training_id, student_id, status, currency, agreed_price_cents, sold_cents, net_collected_cents, remaining_cents, overdue_cents, overpaid_cents, installments_gap_cents",
        ["enrollment_id"]
      );
      return {
        filename: file("inscriptions"),
        headers: [
          ...WHO, "Statut", "Devise", "Prix convenu", "CA vendu retenu",
          "Encaissé net", "Reste à percevoir", "Dont en retard",
          "Trop-perçu", "Écart échéances / prix",
        ],
        rows: rows.map((b) => {
          const t = r.tr.get(b.training_id);
          const s = r.st.get(b.student_id);
          return [
            t ? (r.act.get(t.activity_id) ?? "") : "",
            t?.name ?? "",
            s?.last_name ?? "",
            s?.first_name ?? "",
            ENROLLMENT_STATUS[b.status] ?? b.status,
            b.currency,
            euros(b.agreed_price_cents),
            euros(b.sold_cents),
            euros(b.net_collected_cents),
            euros(b.remaining_cents),
            euros(b.overdue_cents),
            euros(b.overpaid_cents),
            euros(b.installments_gap_cents),
          ];
        }),
      };
    }
      
    case "echeances": {
      const r = await refs(db);
      const rows = await all(
        db,
        "installment_status",
        "enrollment_id, label, due_date, amount_cents, paid_cents, remaining_cents, status",
        ["enrollment_id", "due_date", "installment_id"]
      );
      const cur = new Map<string, string>(
        (await all(db, "enrollments", "id, currency", ["id"])).map((e) => [e.id, e.currency])
      );
      return {
        filename: file("echeances"),
        headers: [
          ...WHO, "Libellé", "Date prévue", "Devise", "Montant", "Payé",
          "Reste", "Statut",
        ],
        rows: rows.map((i) => [
          ...who(r, i.enrollment_id),
          i.label,
          formatDate(i.due_date),
          cur.get(i.enrollment_id) ?? "",
          euros(i.amount_cents),
          euros(i.paid_cents),
          euros(i.remaining_cents),
          INST[i.status] ?? i.status,
        ]),
      };
    }

    case "paiements": {
      const r = await refs(db);
      const rows = await all(
        db,
        "payments",
        "enrollment_id, method, paid_at, currency, gross_cents, fee_cents, net_cents, reference, notes",
        ["paid_at", "id"]
      );
      return {
        filename: file("paiements"),
        headers: [
          ...WHO, "Date", "Moyen", "Devise", "Montant brut", "Frais", "Net",
          "Référence", "Notes",
        ],
        rows: rows.map((p) => [
          ...who(r, p.enrollment_id),
          formatDate(p.paid_at),
          METHOD[p.method] ?? p.method,
          p.currency,
          euros(p.gross_cents),
          euros(p.fee_cents),
          euros(p.net_cents),
          p.reference,
          p.notes,
        ]),
      };
    }

    case "remboursements": {
      const r = await refs(db);
      const rows = await all(
        db,
        "refunds",
        "enrollment_id, refunded_at, currency, amount_cents, method, reason, reference",
        ["refunded_at", "id"]
      );
      return {
        filename: file("remboursements"),
        headers: [
          ...WHO, "Date", "Moyen", "Devise", "Montant", "Motif", "Référence",
        ],
        rows: rows.map((x) => [
          ...who(r, x.enrollment_id),
          formatDate(x.refunded_at),
          METHOD[x.method] ?? x.method,
          x.currency,
          euros(x.amount_cents),
          x.reason,
          x.reference,
        ]),
      };
    }
      
    case "depenses": {
      const r = await refs(db);
      const [rows, cats, atts] = await Promise.all([
        all(
          db,
          "expense_status",
          "id, activity_id, training_id, category_id, incurred_on, due_date, paid_at, currency, amount_cents, vendor, notes, status",
          ["incurred_on", "id"]
        ),
        all(db, "expense_categories", "id, label", ["id"]),
        all(db, "attachments", "id, expense_id", ["id"]),
      ]);
      const labels = new Map<string, string>(cats.map((c) => [c.id, c.label]));
      const counts = new Map<string, number>();
      for (const a of atts) {
        if (a.expense_id) {
          counts.set(a.expense_id, (counts.get(a.expense_id) ?? 0) + 1);
        }
      }
      return {
        filename: file("depenses"),
        headers: [
          "Projet", "Formation", "Catégorie", "Fournisseur",
          "Date de la dépense", "Échéance", "Date de paiement", "Devise",
          "Montant", "Statut", "Justificatifs", "Notes",
        ],
        rows: rows.map((x) => [
          r.act.get(x.activity_id) ?? "",
          x.training_id ? (r.tr.get(x.training_id)?.name ?? "") : "",
          labels.get(x.category_id) ?? "",
          x.vendor,
          formatDate(x.incurred_on),
          formatDate(x.due_date),
          formatDate(x.paid_at),
          x.currency,
          euros(x.amount_cents),
          EXP[x.status] ?? x.status,
          counts.get(x.id) ?? 0,
          x.notes,
        ]),
      };
    }

    case "abonnements": {
      const r = await refs(db);
      const [rows, cats] = await Promise.all([
        all(
          db,
          "subscriptions",
          "activity_id, category_id, vendor, amount_cents, currency, period, next_date, is_active, notes",
          ["created_at", "id"]
        ),
        all(db, "expense_categories", "id, label", ["id"]),
      ]);
      const labels = new Map<string, string>(cats.map((c) => [c.id, c.label]));
      return {
        filename: file("abonnements"),
        headers: [
          "Projet", "Fournisseur", "Catégorie", "Devise", "Montant", "Rythme",
          "Prochain prélèvement", "Actif", "Notes",
        ],
        rows: rows.map((s) => [
          r.act.get(s.activity_id) ?? "",
          s.vendor,
          labels.get(s.category_id) ?? "",
          s.currency,
          euros(s.amount_cents),
          s.period === "annuel" ? "Annuel" : "Mensuel",
          formatDate(s.next_date),
          s.is_active ? "Oui" : "Non",
          s.notes,
        ]),
      };
    }

    case "virements": {
      if (!isOwner) return null;
      const rows = await all(
        db,
        "transfers",
        "transferred_on, currency, amount_cents, notes",
        ["transferred_on", "id"]
      );
      return {
        filename: file("virements-perso"),
        headers: ["Date", "Devise", "Montant", "Note"],
        rows: rows.map((t) => [
          formatDate(t.transferred_on),
          t.currency,
          euros(t.amount_cents),
          t.notes,
        ]),
      };
    }

    case "depenses-perso": {
      if (!isOwner) return null;
      const [rows, cats] = await Promise.all([
        all(
          db,
          "personal_expenses",
          "spent_on, currency, amount_cents, category_id, notes",
          ["spent_on", "id"]
        ),
        all(db, "personal_expense_categories", "id, label, is_saving", ["id"]),
      ]);
      const cat = new Map<string, Row>(cats.map((c) => [c.id, c]));
      return {
        filename: file("depenses-perso"),
        headers: ["Date", "Catégorie", "Type", "Devise", "Montant", "Note"],
        rows: rows.map((x) => [
          formatDate(x.spent_on),
          cat.get(x.category_id)?.label ?? "",
          cat.get(x.category_id)?.is_saving ? "Investissement" : "Dépense",
          x.currency,
          euros(x.amount_cents),
          x.notes,
        ]),
      };
    }

    default:
      return null;
  }
}
