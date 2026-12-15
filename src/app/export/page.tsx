import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { getCurrentProject } from "@/lib/project";

export const dynamic = "force-dynamic";

const GROUPS: { title: string; owner?: boolean; items: [string, string][] }[] = [
  {
    title: "Activité pro",
    items: [
      ["formations", "Formations et offres"],
      ["eleves", "Élèves et clients"],
      ["inscriptions", "Inscriptions et soldes"],
      ["echeances", "Échéances"],
      ["paiements", "Paiements"],
      ["remboursements", "Remboursements"],
      ["depenses", "Dépenses"],
      ["abonnements", "Abonnements"],
    ],
  },
  {
    title: "Perso (privé)",
    owner: true,
    items: [
      ["virements", "Virements vers le perso"],
      ["depenses-perso", "Dépenses perso"],
    ],
  },
];

export default async function Export() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    redirect("/login");
  }
  const { isOwner } = await getCurrentProject();

  return (
    <main className="mx-auto max-w-xl p-4">
      <h1 className="mb-1 text-2xl font-semibold">Exporter mes données</h1>
      <p className="mb-6 text-sm text-brown-soft">
        Fichiers CSV prêts pour Excel (séparateur point-virgule, montants avec
        virgule, dates jj/mm/aaaa). Chaque fichier contient toutes les lignes,
        tous projets confondus : la colonne Projet permet de filtrer. Les
        montants gardent leur devise d&apos;origine.
      </p>

      {GROUPS.filter((g) => !g.owner || isOwner).map((g) => (
        <section key={g.title} className="mb-6">
          <h2 className="mb-2 text-lg font-semibold">{g.title}</h2>
          <ul className="grid gap-2">
            {g.items.map(([key, label]) => (
              <li key={key}>
                <a
                  href={`/export/${key}`}
                  download
                  className="flex items-center justify-between rounded-xl bg-beige p-4 text-sm font-medium"
                >
                  <span>{label}</span>
                  <span className="text-terracotta">Télécharger</span>
                </a>
              </li>
            ))}
          </ul>
        </section>
      ))}

      <p className="rounded-xl bg-beige p-4 text-xs text-brown-soft">
        Ces fichiers contiennent des données personnelles (noms, e-mails,
        téléphones) : ne les envoyez pas par e-mail non protégé et supprimez-les
        après usage. Les photos de justificatifs ne sont pas incluses : elles
        sont conservées dans la sauvegarde chiffrée.
      </p>
    </main>
  );
}
