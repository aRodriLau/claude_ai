"use client";

import { useEffect, useState } from "react";

type Employee = { id: string; name: string; email: string };

type SummaryRow = {
  userId: string;
  name: string;
  email: string;
  totalHours: number;
  entriesCount: number;
  ferieDays: number;
  permessoHours: number;
  malattiaDays: number;
};

function firstOfMonth() {
  const now = new Date();
  return new Date(now.getFullYear(), now.getMonth(), 1).toISOString().slice(0, 10);
}

function today() {
  return new Date().toISOString().slice(0, 10);
}

export default function ReportManager() {
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [from, setFrom] = useState(firstOfMonth());
  const [to, setTo] = useState(today());
  const [userId, setUserId] = useState("");
  const [summary, setSummary] = useState<SummaryRow[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch("/api/employees")
      .then((r) => r.json())
      .then((data) => setEmployees(data.filter((e: { role: string }) => e.role === "EMPLOYEE")));
  }, []);

  async function load() {
    setLoading(true);
    const params = new URLSearchParams({ from, to });
    if (userId) params.set("userId", userId);
    const res = await fetch(`/api/report?${params.toString()}`);
    if (res.ok) {
      const data = await res.json();
      setSummary(data.summary);
    }
    setLoading(false);
  }

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function handleExport() {
    const params = new URLSearchParams({ from, to });
    if (userId) params.set("userId", userId);
    window.open(`/api/report/export?${params.toString()}`, "_blank");
  }

  const totalHours = summary.reduce((sum, r) => sum + r.totalHours, 0);

  return (
    <div className="flex flex-col gap-6">
      <h1 className="text-xl font-semibold text-zinc-900">Report ore</h1>

      <div className="flex flex-wrap items-end gap-3 rounded-xl border border-zinc-200 bg-white p-4">
        <div className="flex flex-col gap-1">
          <label className="text-xs font-medium text-zinc-600">Dal</label>
          <input
            type="date"
            value={from}
            onChange={(e) => setFrom(e.target.value)}
            className="rounded-md border border-zinc-300 px-2 py-1.5 text-sm"
          />
        </div>
        <div className="flex flex-col gap-1">
          <label className="text-xs font-medium text-zinc-600">Al</label>
          <input
            type="date"
            value={to}
            onChange={(e) => setTo(e.target.value)}
            className="rounded-md border border-zinc-300 px-2 py-1.5 text-sm"
          />
        </div>
        <div className="flex flex-col gap-1">
          <label className="text-xs font-medium text-zinc-600">Dipendente</label>
          <select
            value={userId}
            onChange={(e) => setUserId(e.target.value)}
            className="rounded-md border border-zinc-300 px-2 py-1.5 text-sm"
          >
            <option value="">Tutti</option>
            {employees.map((emp) => (
              <option key={emp.id} value={emp.id}>
                {emp.name}
              </option>
            ))}
          </select>
        </div>
        <button
          onClick={load}
          className="rounded-md bg-zinc-900 px-4 py-1.5 text-sm font-medium text-white hover:bg-zinc-800"
        >
          Filtra
        </button>
        <button
          onClick={handleExport}
          className="rounded-md border border-zinc-300 px-4 py-1.5 text-sm font-medium text-zinc-700 hover:bg-zinc-50"
        >
          Esporta Excel
        </button>
      </div>

      <div className="overflow-hidden rounded-xl border border-zinc-200 bg-white">
        <table className="w-full text-sm">
          <thead className="bg-zinc-50 text-left text-xs font-medium uppercase text-zinc-500">
            <tr>
              <th className="px-4 py-2">Dipendente</th>
              <th className="px-4 py-2">Totale ore</th>
              <th className="px-4 py-2">Registrazioni</th>
              <th className="px-4 py-2">Giorni ferie</th>
              <th className="px-4 py-2">Ore permesso</th>
              <th className="px-4 py-2">Giorni malattia</th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr>
                <td colSpan={6} className="px-4 py-6 text-center text-zinc-500">
                  Caricamento...
                </td>
              </tr>
            ) : summary.length === 0 ? (
              <tr>
                <td colSpan={6} className="px-4 py-6 text-center text-zinc-500">
                  Nessun dato per il periodo selezionato.
                </td>
              </tr>
            ) : (
              summary.map((row) => (
                <tr key={row.userId} className="border-t border-zinc-100">
                  <td className="px-4 py-2">{row.name}</td>
                  <td className="px-4 py-2">{row.totalHours}</td>
                  <td className="px-4 py-2">{row.entriesCount}</td>
                  <td className="px-4 py-2">{row.ferieDays}</td>
                  <td className="px-4 py-2">{row.permessoHours}</td>
                  <td className="px-4 py-2">{row.malattiaDays}</td>
                </tr>
              ))
            )}
          </tbody>
          {summary.length > 0 && (
            <tfoot>
              <tr className="border-t border-zinc-200 bg-zinc-50 font-medium">
                <td className="px-4 py-2">Totale</td>
                <td className="px-4 py-2">{totalHours}</td>
                <td colSpan={4} />
              </tr>
            </tfoot>
          )}
        </table>
      </div>
    </div>
  );
}
