import Link from "next/link";
import { prisma } from "@/lib/prisma";
import PendingAbsences from "@/components/PendingAbsences";

function startOfMonth() {
  const now = new Date();
  return new Date(now.getFullYear(), now.getMonth(), 1);
}

export default async function AdminOverviewPage() {
  const [employeeCount, pendingCount, hoursThisMonth] = await Promise.all([
    prisma.user.count({ where: { role: "EMPLOYEE", active: true } }),
    prisma.absence.count({ where: { status: "PENDING" } }),
    prisma.timeEntry.aggregate({
      _sum: { hours: true },
      where: { date: { gte: startOfMonth() } },
    }),
  ]);

  return (
    <div className="flex flex-col gap-6">
      <h1 className="text-xl font-semibold text-zinc-900">Panoramica</h1>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div className="rounded-xl border border-zinc-200 bg-white p-4">
          <p className="text-xs font-medium uppercase text-zinc-500">Dipendenti attivi</p>
          <p className="mt-1 text-2xl font-semibold text-zinc-900">{employeeCount}</p>
        </div>
        <div className="rounded-xl border border-zinc-200 bg-white p-4">
          <p className="text-xs font-medium uppercase text-zinc-500">Richieste in attesa</p>
          <p className="mt-1 text-2xl font-semibold text-zinc-900">{pendingCount}</p>
        </div>
        <div className="rounded-xl border border-zinc-200 bg-white p-4">
          <p className="text-xs font-medium uppercase text-zinc-500">Ore registrate (mese)</p>
          <p className="mt-1 text-2xl font-semibold text-zinc-900">
            {hoursThisMonth._sum.hours ?? 0}
          </p>
        </div>
      </div>

      <div className="flex items-center justify-between">
        <h2 className="text-sm font-semibold text-zinc-700">Richieste in attesa di approvazione</h2>
        <Link href="/admin/report" className="text-sm text-zinc-600 hover:text-zinc-900">
          Vai al report completo →
        </Link>
      </div>

      <PendingAbsences />
    </div>
  );
}
