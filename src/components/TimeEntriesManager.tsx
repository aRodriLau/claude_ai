"use client";

import { useEffect, useMemo, useState } from "react";

type TimeEntry = {
  id: string;
  date: string;
  checkIn: string | null;
  checkOut: string | null;
  hours: number;
  note: string | null;
};

function currentMonth() {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`;
}

function monthRange(month: string) {
  const [y, m] = month.split("-").map(Number);
  const from = new Date(y, m - 1, 1);
  const to = new Date(y, m, 0);
  return {
    from: from.toISOString().slice(0, 10),
    to: to.toISOString().slice(0, 10),
  };
}

function toTimeInput(iso: string | null) {
  if (!iso) return "";
  return new Date(iso).toTimeString().slice(0, 5);
}

function nowDate() {
  return new Date().toISOString().slice(0, 10);
}

function nowTime() {
  return new Date().toTimeString().slice(0, 5);
}

export default function TimeEntriesManager() {
  const [month, setMonth] = useState(currentMonth());
  const [entries, setEntries] = useState<TimeEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [editingId, setEditingId] = useState<string | null>(null);
  const [date, setDate] = useState("");
  const [checkIn, setCheckIn] = useState("");
  const [checkOut, setCheckOut] = useState("");
  const [note, setNote] = useState("");

  const { from, to } = useMemo(() => monthRange(month), [month]);

  async function load() {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch(`/api/time-entries?from=${from}&to=${to}`);
      if (!res.ok) throw new Error("Errore nel caricamento");
      const data = await res.json();
      setEntries(data);
    } catch {
      setError("Impossibile caricare le ore.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [month]);

  function resetForm() {
    setEditingId(null);
    setDate("");
    setCheckIn("");
    setCheckOut("");
    setNote("");
  }

  function startEdit(entry: TimeEntry) {
    setEditingId(entry.id);
    setDate(entry.date.slice(0, 10));
    setCheckIn(toTimeInput(entry.checkIn));
    setCheckOut(toTimeInput(entry.checkOut));
    setNote(entry.note ?? "");
  }

  function fillClockIn() {
    setDate(nowDate());
    setCheckIn(nowTime());
  }

  function fillClockOut() {
    setCheckOut(nowTime());
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);

    const payload = { date, checkIn, checkOut: checkOut || null, note: note || null };

    const res = await fetch(
      editingId ? `/api/time-entries/${editingId}` : "/api/time-entries",
      {
        method: editingId ? "PUT" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      }
    );

    if (!res.ok) {
      const data = await res.json().catch(() => null);
      setError(
        typeof data?.error === "string"
          ? data.error
          : "Errore nel salvataggio. Controlla i dati inseriti."
      );
      return;
    }

    resetForm();
    load();
  }

  async function handleDelete(id: string) {
    if (!confirm("Eliminare questa registrazione?")) return;
    const res = await fetch(`/api/time-entries/${id}`, { method: "DELETE" });
    if (res.ok) load();
  }

  const totalHours = entries.reduce((sum, e) => sum + e.hours, 0);

  return (
    <div className="flex flex-col gap-6">
      <div className="flex items-center justify-between">
        <h1 className="text-xl font-semibold text-zinc-900">Le mie ore</h1>
        <input
          type="month"
          value={month}
          onChange={(e) => setMonth(e.target.value)}
          className="rounded-md border border-zinc-300 px-3 py-1.5 text-sm"
        />
      </div>

      <form
        onSubmit={handleSubmit}
        className="grid grid-cols-1 gap-3 rounded-xl border border-zinc-200 bg-white p-4 sm:grid-cols-5"
      >
        <div className="flex flex-col gap-1">
          <label className="text-xs font-medium text-zinc-600">Data</label>
          <input
            type="date"
            required
            value={date}
            onChange={(e) => setDate(e.target.value)}
            className="rounded-md border border-zinc-300 px-2 py-1.5 text-sm"
          />
        </div>
        <div className="flex flex-col gap-1">
          <label className="text-xs font-medium text-zinc-600">Entrata</label>
          <div className="flex gap-1">
            <input
              type="time"
              required
              value={checkIn}
              onChange={(e) => setCheckIn(e.target.value)}
              className="w-full rounded-md border border-zinc-300 px-2 py-1.5 text-sm"
            />
            <button
              type="button"
              onClick={fillClockIn}
              title="Timbra ora"
              className="rounded-md border border-zinc-300 px-2 text-xs text-zinc-600 hover:bg-zinc-50"
            >
              Ora
            </button>
          </div>
        </div>
        <div className="flex flex-col gap-1">
          <label className="text-xs font-medium text-zinc-600">Uscita</label>
          <div className="flex gap-1">
            <input
              type="time"
              value={checkOut}
              onChange={(e) => setCheckOut(e.target.value)}
              className="w-full rounded-md border border-zinc-300 px-2 py-1.5 text-sm"
            />
            <button
              type="button"
              onClick={fillClockOut}
              title="Timbra ora"
              className="rounded-md border border-zinc-300 px-2 text-xs text-zinc-600 hover:bg-zinc-50"
            >
              Ora
            </button>
          </div>
        </div>
        <div className="flex flex-col gap-1">
          <label className="text-xs font-medium text-zinc-600">Note (opzionale)</label>
          <input
            type="text"
            value={note}
            onChange={(e) => setNote(e.target.value)}
            className="rounded-md border border-zinc-300 px-2 py-1.5 text-sm"
          />
        </div>
        <div className="flex items-end gap-2">
          <button
            type="submit"
            className="flex-1 rounded-md bg-zinc-900 px-3 py-1.5 text-sm font-medium text-white hover:bg-zinc-800"
          >
            {editingId ? "Salva modifiche" : "Aggiungi"}
          </button>
          {editingId && (
            <button
              type="button"
              onClick={resetForm}
              className="rounded-md border border-zinc-300 px-3 py-1.5 text-sm text-zinc-700 hover:bg-zinc-50"
            >
              Annulla
            </button>
          )}
        </div>
      </form>

      {error && <p className="text-sm text-red-600">{error}</p>}

      <div className="overflow-hidden rounded-xl border border-zinc-200 bg-white">
        <table className="w-full text-sm">
          <thead className="bg-zinc-50 text-left text-xs font-medium uppercase text-zinc-500">
            <tr>
              <th className="px-4 py-2">Data</th>
              <th className="px-4 py-2">Entrata</th>
              <th className="px-4 py-2">Uscita</th>
              <th className="px-4 py-2">Ore</th>
              <th className="px-4 py-2">Note</th>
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
            ) : entries.length === 0 ? (
              <tr>
                <td colSpan={6} className="px-4 py-6 text-center text-zinc-500">
                  Nessuna registrazione per questo mese.
                </td>
              </tr>
            ) : (
              entries.map((entry) => (
                <tr key={entry.id} className="border-t border-zinc-100">
                  <td className="px-4 py-2">
                    {new Date(entry.date).toLocaleDateString("it-IT")}
                  </td>
                  <td className="px-4 py-2">{toTimeInput(entry.checkIn) || "-"}</td>
                  <td className="px-4 py-2">
                    {toTimeInput(entry.checkOut) || (
                      <span className="text-amber-600">in corso</span>
                    )}
                  </td>
                  <td className="px-4 py-2">{entry.hours}</td>
                  <td className="px-4 py-2 text-zinc-500">{entry.note}</td>
                  <td className="px-4 py-2 text-right">
                    <button
                      onClick={() => startEdit(entry)}
                      className="mr-3 text-zinc-600 hover:text-zinc-900"
                    >
                      Modifica
                    </button>
                    <button
                      onClick={() => handleDelete(entry.id)}
                      className="text-red-600 hover:text-red-800"
                    >
                      Elimina
                    </button>
                  </td>
                </tr>
              ))
            )}
          </tbody>
          {entries.length > 0 && (
            <tfoot>
              <tr className="border-t border-zinc-200 bg-zinc-50 font-medium">
                <td className="px-4 py-2">Totale</td>
                <td colSpan={2} />
                <td className="px-4 py-2">{totalHours}</td>
                <td colSpan={2} />
              </tr>
            </tfoot>
          )}
        </table>
      </div>
    </div>
  );
}
