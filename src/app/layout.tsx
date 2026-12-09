import type { Metadata, Viewport } from "next";
import "./globals.css";
import Nav from "@/components/nav";
import { createClient } from "@/lib/supabase/server";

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
  try {
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    signedIn = !!user;
  } catch {
    signedIn = false;
  }

  return (
    <html lang="fr">
      <body className="min-h-screen bg-cream text-brown">
        {signedIn && <Nav />}
        <div className={signedIn ? "pb-24 md:pb-0 md:pl-56" : ""}>{children}</div>
      </body>
    </html>
  );
}
