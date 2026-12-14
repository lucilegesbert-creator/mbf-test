"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import ProjectSwitcher from "./project-switcher";

type Item = { href: string; label: string };
type P = { slug: string; name: string };

const KA_ITEMS: Item[] = [
  { href: "/", label: "Accueil" },
  { href: "/formations", label: "Formations" },
  { href: "/eleves", label: "Élèves" },
  { href: "/depenses", label: "Dépenses" },
];

const OTHER_ITEMS: Item[] = [
  { href: "/", label: "Accueil" },
  { href: "/offres", label: "Offres" },
  { href: "/depenses", label: "Dépenses" },
  { href: "/abonnements", label: "Abonnements" },
];

const PERSO_ITEMS: Item[] = [
  { href: "/perso", label: "Solde" },
  { href: "/perso/virements", label: "Virements" },
  { href: "/perso/depenses", label: "Dépenses" },
];

export default function Nav({
  projects,
  currentSlug,
}: {
  projects: P[];
  currentSlug: string;
}) {
  const pathname = usePathname();
  const perso = currentSlug === "perso";
  const items = perso
    ? PERSO_ITEMS
    : currentSlug === "ka-francophone"
      ? KA_ITEMS
      : OTHER_ITEMS;
  const plusHref = perso ? "/perso/depenses/nouvelle" : "/nouvelle";
  const half = Math.ceil(items.length / 2);
  const left = items.slice(0, half);
  const right = items.slice(half);
  const isActive = (href: string) =>
    href === "/" || href === "/perso"
      ? pathname === href
      : pathname.startsWith(href);

  const mobileItem = (it: Item) => (
    <li key={it.href} className="flex-1">
      <Link
        href={it.href}
        className={`flex h-14 items-center justify-center text-xs font-medium ${
          isActive(it.href) ? "text-terracotta" : "text-brown-soft"
        }`}
      >
        {it.label}
      </Link>
    </li>
  );

  return (
    <>
      <header
        className="fixed inset-x-0 top-0 z-20 border-b border-sand bg-beige px-4 pb-2 md:hidden"
        style={{ paddingTop: "calc(env(safe-area-inset-top) + 0.5rem)" }}
      >
        <ProjectSwitcher projects={projects} currentSlug={currentSlug} />
      </header>

      <nav
        className="fixed inset-x-0 bottom-0 z-20 border-t border-sand bg-beige md:hidden"
        style={{ paddingBottom: "env(safe-area-inset-bottom)" }}
      >
        <ul className="mx-auto flex max-w-md items-center justify-around">
          {left.map(mobileItem)}
          <li className="flex flex-1 justify-center">
            <Link
              href={plusHref}
              aria-label="Nouvelle opération"
              className="-mt-6 flex h-14 w-14 items-center justify-center rounded-full bg-terracotta text-3xl text-cream shadow"
            >
              +
            </Link>
          </li>
          {right.map(mobileItem)}
        </ul>
      </nav>

      <aside className="hidden border-r border-sand bg-beige p-5 md:fixed md:inset-y-0 md:left-0 md:flex md:w-56 md:flex-col">
        <p className="mb-3 text-lg font-semibold text-brown">My Business Finance</p>
        <div className="mb-5">
          <ProjectSwitcher projects={projects} currentSlug={currentSlug} />
        </div>
        <Link
          href={plusHref}
          className="mb-6 rounded-lg bg-terracotta px-4 py-2 text-center text-sm font-medium text-cream"
        >
          {perso ? "+ Nouvelle dépense" : "+ Nouvelle opération"}
        </Link>
        <ul className="grid gap-1">
          {items.map((it) => (
            <li key={it.href}>
              <Link
                href={it.href}
                className={`block rounded-lg px-3 py-2 text-sm ${
                  isActive(it.href)
                    ? "bg-sand font-medium text-brown"
                    : "text-brown-soft hover:bg-sand"
                }`}
              >
                {it.label}
              </Link>
            </li>
          ))}
        </ul>
      </aside>
    </>
  );
}
