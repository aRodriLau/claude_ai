import Link from "next/link";
import { auth, signOut } from "@/lib/auth";

export default async function Navbar() {
  const session = await auth();
  if (!session) return null;

  const isAdmin = session.user.role === "ADMIN";

  return (
    <header className="border-b border-zinc-200 bg-white">
      <div className="mx-auto flex max-w-5xl items-center justify-between px-4 py-3">
        <div className="flex items-center gap-6">
          <span className="font-semibold text-zinc-900">Gestione Ore</span>
          <nav className="flex items-center gap-4 text-sm text-zinc-600">
            {isAdmin ? (
              <>
                <Link href="/admin" className="hover:text-zinc-900">
                  Panoramica
                </Link>
                <Link href="/admin/employees" className="hover:text-zinc-900">
                  Dipendenti
                </Link>
                <Link href="/admin/report" className="hover:text-zinc-900">
                  Report
                </Link>
              </>
            ) : (
              <>
                <Link href="/dashboard" className="hover:text-zinc-900">
                  Le mie ore
                </Link>
                <Link href="/dashboard/absences" className="hover:text-zinc-900">
                  Ferie e permessi
                </Link>
              </>
            )}
          </nav>
        </div>

        <div className="flex items-center gap-3 text-sm">
          <span className="text-zinc-500">{session.user.name}</span>
          <form
            action={async () => {
              "use server";
              await signOut({ redirectTo: "/login" });
            }}
          >
            <button
              type="submit"
              className="rounded-md border border-zinc-300 px-3 py-1.5 text-zinc-700 hover:bg-zinc-50"
            >
              Esci
            </button>
          </form>
        </div>
      </div>
    </header>
  );
}
