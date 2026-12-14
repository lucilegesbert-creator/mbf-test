import type { Metadata, Viewport } from "next";
import "./globals.css";
import Nav from "@/components/nav";
import { createClient } from "@/lib/supabase/server";
import { getCurrentProject, type Project } from "@/lib/project";

export const metadata: Metadata = {
  title: "My Business Finance",
  description: "Gestion financière privée",
  appleWebApp: { capable: true, title: "MBF", statusBarStyle: "default" },
};

export const viewport: Viewport = {
  themeColor: "#C4694A",
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

export default async function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  let signedIn = false;
  let projects: Project[] = [];
  let current: Project | null = null;
  let isOwner = false;
  let isPersonal = false;
  try {
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    signedIn = !!user;
    if (user) {
      const r = await getCurrentProject();
      projects = r.projects;
      current = r.current;
      isOwner = r.isOwner;
      isPersonal = r.isPersonal;
    }
  } catch {
    signedIn = false;
  }

  const switcher = projects.map((p) => ({ slug: p.slug, name: p.name }));
  if (isOwner) {
    switcher.push({ slug: "perso", name: "Perso (privé)" });
  }

  return (
    <html lang="fr">
      <body className="min-h-screen bg-cream text-brown">
        {signedIn && (
          <Nav
            projects={switcher}
            currentSlug={isPersonal ? "perso" : (current?.slug ?? "ka-francophone")}
          />
        )}
        <div
          className={
            signedIn
              ? "pt-[calc(3.5rem+env(safe-area-inset-top))] pb-24 md:pb-0 md:pl-56 md:pt-0"
              : ""
          }
        >
          {children}
        </div>
      </body>
    </html>
  );
}
