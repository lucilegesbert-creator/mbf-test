"use client";

import { setProject } from "@/app/projet/actions";

type P = { slug: string; name: string };

export default function ProjectSwitcher({
  projects,
  currentSlug,
}: {
  projects: P[];
  currentSlug: string;
}) {
  if (projects.length < 2) {
    return (
      <p className="text-sm font-semibold text-brown">
        {projects[0]?.name ?? "My Business Finance"}
      </p>
    );
  }
  return (
    <form action={setProject} key={currentSlug}>
      <select
        name="slug"
        defaultValue={currentSlug}
        aria-label="Projet"
        onChange={(e) => e.currentTarget.form?.requestSubmit()}
        className="w-full rounded-lg border border-sand bg-white px-3 py-2 text-sm font-medium text-brown"
      >
        {projects.map((p) => (
          <option key={p.slug} value={p.slug}>
            {p.name}
          </option>
        ))}
      </select>
    </form>
  );
}
