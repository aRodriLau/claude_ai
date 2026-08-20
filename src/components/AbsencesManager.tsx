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
};

const TYPE_LABELS: Record<Absence["type"], string> = {
  FERIE: "Ferie",
  PERMESSO: "Permesso",
  MALATTIA: "Malattia",
  ALTRO: "Altro",
};

const STATUS_LABELS: Record<Absence["status"], string> = {
  PENDING: "In attesa",
  APPROVED: "Approvata",
  REJECTED: "Rifiutata",
};

const STATUS_COLORS: Record<Absence["status"], string> = {
  PENDING: "bg-amber-100 text-amber-800",
  APPROVED: "bg-green-100 text-green-800",
  REJECTED: "bg-red-100 text-red-800",
};

export default function AbsencesManager() {
  const [absences, setAbsences] = useState<Absence[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [type, setType] = useState<Absence["type"]>("FERIE");
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [hours, setHours] = useState("");
  const [note, setNote] = useState("");

  async function load() {
    setLoading(true);
    try {
      const res = await fetch("/api/absences");
      if (!res.ok) throw new Error();
      setAbsences(await res.json());
    } catch {
      setError("Impossibile caricare le richieste.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    load();
  }, []);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);

    const res = await fetch("/api/absences", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        type,
        startDate,
        endDate,
        hours: hours ? Number(hours) : null,
        note: note || null,
      }),
    });

    if (!res.ok) {
      setError("Errore nell'invio della richiesta.");
      return;
    }

    setType("FERIE");
    setStartDate("");
    setEndDate("");
    setHours("");
    setNote("");
    load();
  }

  async function handleDelete(id: string) {
    if (!confirm("Eliminare questa richiesta?")) return;
    const res = await fetch(`/api/absences/${id}`, { method: "DELETE" });
    if (res.ok) load();
    else setError("Impossibile eliminare: la richiesta è già stata gestita.");
  }

  return (
    <div className="flex flex-col gap-6">
      <h1 className="text-xl font-semibold text-zinc-900">Ferie e permessi</h1>

      <form
        onSubmit={handleSubmit}
        className="grid grid-cols-1 gap-3 rounded-xl border border-zinc-200 bg-white p-4 sm:grid-cols-5"
      >
        <div className="flex flex-col gap-1">
          <label className="text-xs font-medium text-zinc-600">Tipo</label>
          <select
            value={type}
            onChange={(e) => setType(e.target.value as Absence["type"])}
            className="rounded-md border border-zinc-300 px-2 py-1.5 text-sm"
          >
            {Object.entries(TYPE_LABELS).map(([value, label]) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </select>
        </div>
        <div className="flex flex-col gap-1">
          <label className="text-xs font-medium text-zinc-600">Dal</label>
          <input
            type="date"
            required
            value={startDate}
            onChange={(e) => setStartDate(e.target.value)}
            className="rounded-md border border-zinc-300 px-2 py-1.5 text-sm"
          />
        </div>
        <div className="flex flex-col gap-1">
          <label className="text-xs font-medium text-zinc-600">Al</label>
          <input
            type="date"
            required
            value={endDate}
            onChange={(e) => setEndDate(e.target.value)}
            className="rounded-md border border-zinc-300 px-2 py-1.5 text-sm"
          />
        </div>
        <div className="flex flex-col gap-1">
          <label className="text-xs font-medium text-zinc-600">Ore (se parziale)</label>
          <input
            type="number"
            step="0.25"
            min="0"
            max="24"
            value={hours}
            onChange={(e) => setHours(e.target.value)}
            className="rounded-md border border-zinc-300 px-2 py-1.5 text-sm"
          />
        </div>
        <div className="flex flex-col gap-1">
          <label className="text-xs font-medium text-zinc-600">Note</label>
          <input
            type="text"
            value={note}
            onChange={(e) => setNote(e.target.value)}
            className="rounded-md border border-zinc-300 px-2 py-1.5 text-sm"
          />
        </div>
        <div className="sm:col-span-5">
          <button
            type="submit"
            className="rounded-md bg-zinc-900 px-4 py-1.5 text-sm font-medium text-white hover:bg-zinc-800"
          >
            Invia richiesta
          </button>
        </div>
      </form>

      {error && <p className="text-sm text-red-600">{error}</p>}

      <div className="overflow-hidden rounded-xl border border-zinc-200 bg-white">
        <table className="w-full text-sm">
          <thead className="bg-zinc-50 text-left text-xs font-medium uppercase text-zinc-500">
            <tr>
              <th className="px-4 py-2">Tipo</th>
              <th className="px-4 py-2">Periodo</th>
              <th className="px-4 py-2">Ore</th>
              <th className="px-4 py-2">Note</th>
              <th className="px-4 py-2">Stato</th>
              <th className="px-4 py-2 text-right">Azioni</th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr>
                <td colSpan={6} className="px-4 py-6 text-center text-zinc-500">
                  Caricamento...
                </td>
              </tr>
            ) : absences.length === 0 ? (
              <tr>
                <td colSpan={6} className="px-4 py-6 text-center text-zinc-500">
                  Nessuna richiesta.
                </td>
              </tr>
            ) : (
              absences.map((a) => (
                <tr key={a.id} className="border-t border-zinc-100">
                  <td className="px-4 py-2">{TYPE_LABELS[a.type]}</td>
                  <td className="px-4 py-2">
                    {new Date(a.startDate).toLocaleDateString("it-IT")} –{" "}
                    {new Date(a.endDate).toLocaleDateString("it-IT")}
                  </td>
                  <td className="px-4 py-2">{a.hours ?? "-"}</td>
                  <td className="px-4 py-2 text-zinc-500">{a.note}</td>
                  <td className="px-4 py-2">
                    <span
                      className={`rounded-full px-2 py-0.5 text-xs font-medium ${STATUS_COLORS[a.status]}`}
                    >
                      {STATUS_LABELS[a.status]}
                    </span>
                  </td>
                  <td className="px-4 py-2 text-right">
                    {a.status === "PENDING" && (
                      <button
                        onClick={() => handleDelete(a.id)}
                        className="text-red-600 hover:text-red-800"
                      >
                        Elimina
                      </button>
                    )}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
