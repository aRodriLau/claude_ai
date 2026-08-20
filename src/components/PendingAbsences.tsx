"use client";

import { useEffect, useState } from "react";

type Absence = {
  id: string;
  type: "FERIE" | "PERMESSO" | "MALATTIA" | "ALTRO";
  startDate: string;
  endDate: string;
  hours: number | null;
  note: string | null;
  status: "PENDING" | "APPROVED" | "REJECTED";
  user: { name: string; email: string };
};

const TYPE_LABELS: Record<Absence["type"], string> = {
  FERIE: "Ferie",
  PERMESSO: "Permesso",
  MALATTIA: "Malattia",
  ALTRO: "Altro",
};

export default function PendingAbsences() {
  const [absences, setAbsences] = useState<Absence[]>([]);
  const [loading, setLoading] = useState(true);

  async function load() {
    setLoading(true);
    const res = await fetch("/api/absences?all=true&status=PENDING");
    if (res.ok) setAbsences(await res.json());
    setLoading(false);
  }

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    load();
  }, []);

  async function handleDecision(id: string, status: "APPROVED" | "REJECTED") {
    await fetch(`/api/absences/${id}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status }),
    });
    load();
  }

  if (loading) return <p className="text-sm text-zinc-500">Caricamento...</p>;

  if (absences.length === 0) {
    return (
      <p className="rounded-xl border border-zinc-200 bg-white p-4 text-sm text-zinc-500">
        Nessuna richiesta in attesa.
      </p>
    );
  }

  return (
    <div className="overflow-hidden rounded-xl border border-zinc-200 bg-white">
      <table className="w-full text-sm">
        <thead className="bg-zinc-50 text-left text-xs font-medium uppercase text-zinc-500">
          <tr>
            <th className="px-4 py-2">Dipendente</th>
            <th className="px-4 py-2">Tipo</th>
            <th className="px-4 py-2">Periodo</th>
            <th className="px-4 py-2">Note</th>
            <th className="px-4 py-2 text-right">Azioni</th>
          </tr>
        </thead>
        <tbody>
          {absences.map((a) => (
            <tr key={a.id} className="border-t border-zinc-100">
              <td className="px-4 py-2">{a.user.name}</td>
              <td className="px-4 py-2">{TYPE_LABELS[a.type]}</td>
              <td className="px-4 py-2">
                {new Date(a.startDate).toLocaleDateString("it-IT")} –{" "}
                {new Date(a.endDate).toLocaleDateString("it-IT")}
              </td>
              <td className="px-4 py-2 text-zinc-500">{a.note}</td>
              <td className="px-4 py-2 text-right">
                <button
                  onClick={() => handleDecision(a.id, "APPROVED")}
                  className="mr-3 text-green-700 hover:text-green-900"
                >
                  Approva
                </button>
                <button
                  onClick={() => handleDecision(a.id, "REJECTED")}
                  className="text-red-600 hover:text-red-800"
                >
                  Rifiuta
                </button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
