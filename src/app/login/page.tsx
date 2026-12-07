import { signIn } from "../actions";

export default async function Login({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  const { error } = await searchParams;
  return (
    <main className="mx-auto max-w-sm p-6">
      <h1 className="mb-4 text-2xl font-semibold">Connexion</h1>
      <form action={signIn} className="grid gap-3">
        <input
          name="email"
          type="email"
          placeholder="E-mail"
          required
          className="rounded border p-3"
        />
        <input
          name="password"
          type="password"
          placeholder="Mot de passe"
          required
          className="rounded border p-3"
        />
        <button
          type="submit"
          className="rounded bg-orange-700 p-3 text-white"
        >
          Se connecter
        </button>
        {error && <p className="text-red-700">Identifiants incorrects.</p>}
      </form>
    </main>
  );
}
