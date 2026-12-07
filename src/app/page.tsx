import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { addNote, signOut } from "./actions";

export const dynamic = "force-dynamic";

export default async function Home() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    redirect("/login");
  }
  const { data: notes } = await supabase
    .from("ping_test")
    .select("*")
    .order("created_at", { ascending: false })
    .limit(10);

  return (
    <main className="mx-auto max-w-sm p-6">
      <h1 className="mb-4 text-2xl font-semibold">Test OK</h1>
      <p className="mb-4 text-sm">Connectée : {user.email}</p>
      <form action={addNote} className="mb-6 grid gap-3">
        <input
          name="note"
          placeholder="Une note de test"
          required
          className="rounded border p-3"
        />
        <button
          type="submit"
          className="rounded bg-orange-700 p-3 text-white"
        >
          Enregistrer
        </button>
      </form>
      <ul className="mb-6 list-disc pl-5">
        {notes?.map((n) => (
          <li key={n.id}>{n.note}</li>
        ))}
      </ul>
      <form action={signOut}>
        <button type="submit" className="rounded border p-3">
          Déconnexion
        </button>
      </form>
    </main>
  );
}
