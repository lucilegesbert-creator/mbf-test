"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

type Item = { href: string; label: string; ready: boolean };

const items: Item[] = [
  { href: "/", label: "Accueil", ready: true },
  { href: "/formations", label: "Formations", ready: true },
  { href: "/eleves", label: "Élèves", ready: true },
    { href: "/depenses", label: "Dépenses", ready: true },
];

export default function Nav() {
  const pathname = usePathname();
  const isActive = (href: string) =>
    href === "/" ? pathname === "/" : pathname.startsWith(href);

  const mobileItem = (it: Item) =>
    it.ready ? (
      <Link
        href={it.href}
        className={`flex h-14 items-center justify-center text-xs font-medium ${
          isActive(it.href)
            ? "text-terracotta"
            : "text-brown-soft"
        }`}
      >
        {it.label}
      </Link>
    ) : (
      <span className="flex h-14 items-center justify-center text-xs text-brown-soft opacity-40">
        {it.label}
      </span>
    );

  return (
    <>
      <nav
        className="fixed inset-x-0 bottom-0 z-20 border-t border-sand bg-beige md:hidden"
        style={{ paddingBottom: "env(safe-area-inset-bottom)" }}
      >
        <ul className="mx-auto grid max-w-md grid-cols-5 items-center">
          <li>{mobileItem(items[0])}</li>
          <li>{mobileItem(items[1])}</li>
          <li className="flex justify-center">
            <span
              aria-disabled="true"
              className="-mt-6 flex h-14 w-14 items-center justify-center rounded-full bg-terracotta text-3xl text-cream opacity-50 shadow"
            >
              +
            </span>
          </li>
          <li>{mobileItem(items[2])}</li>
          <li>{mobileItem(items[3])}</li>
        </ul>
      </nav>

      <aside className="hidden border-r border-sand bg-beige p-5 md:fixed md:inset-y-0 md:left-0 md:flex md:w-56 md:flex-col">
        <p className="mb-6 text-lg font-semibold text-brown">My Business Finance</p>
        <span
          aria-disabled="true"
          className="mb-6 rounded-lg bg-terracotta px-4 py-2 text-center text-sm font-medium text-cream opacity-50"
        >
          + Nouvelle opération
        </span>
        <ul className="grid gap-1">
          {items.map((it) => (
            <li key={it.href}>
              {it.ready ? (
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
              ) : (
                <span className="block px-3 py-2 text-sm text-brown-soft opacity-40">
                  {it.label}
                </span>
              )}
            </li>
          ))}
        </ul>
      </aside>
    </>
  );
}
