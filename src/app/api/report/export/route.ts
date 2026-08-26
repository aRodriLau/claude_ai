import { NextRequest, NextResponse } from "next/server";
import ExcelJS from "exceljs";
import { auth } from "@/lib/auth";
import { buildReport } from "@/lib/report";

export async function GET(req: NextRequest) {
  const session = await auth();
  if (!session || session.user.role !== "ADMIN") {
    return NextResponse.json({ error: "Non autorizzato" }, { status: 403 });
  }

  const { searchParams } = new URL(req.url);
  const from = searchParams.get("from") ?? undefined;
  const to = searchParams.get("to") ?? undefined;
  const userId = searchParams.get("userId") ?? undefined;

  const { summary, timeEntries, absences, users } = await buildReport({ from, to, userId });
  const userNameById = new Map(users.map((u) => [u.id, u.name]));

  const workbook = new ExcelJS.Workbook();
  workbook.creator = "Gestione Ore";
  workbook.created = new Date();

  const summarySheet = workbook.addWorksheet("Riepilogo");
  summarySheet.columns = [
    { header: "Dipendente", key: "name", width: 28 },
    { header: "Email", key: "email", width: 28 },
    { header: "Totale ore", key: "totalHours", width: 14 },
    { header: "Registrazioni", key: "entriesCount", width: 14 },
    { header: "Giorni ferie", key: "ferieDays", width: 14 },
    { header: "Ore permesso", key: "permessoHours", width: 14 },
    { header: "Giorni malattia", key: "malattiaDays", width: 16 },
  ];
  summarySheet.getRow(1).font = { bold: true };
  summary.forEach((row) => summarySheet.addRow(row));

  const entriesSheet = workbook.addWorksheet("Ore giornaliere");
  entriesSheet.columns = [
    { header: "Dipendente", key: "name", width: 28 },
    { header: "Data", key: "date", width: 14 },
    { header: "Entrata", key: "checkIn", width: 10 },
    { header: "Uscita", key: "checkOut", width: 10 },
    { header: "Ore", key: "hours", width: 10 },
    { header: "Note", key: "note", width: 40 },
  ];
  entriesSheet.getRow(1).font = { bold: true };
  timeEntries.forEach((e) =>
    entriesSheet.addRow({
      name: userNameById.get(e.userId) ?? "",
      date: e.date.toISOString().slice(0, 10),
      checkIn: e.checkIn ? e.checkIn.toTimeString().slice(0, 5) : "",
      checkOut: e.checkOut ? e.checkOut.toTimeString().slice(0, 5) : "",
      hours: e.hours,
      note: e.note ?? "",
    })
  );

  const absencesSheet = workbook.addWorksheet("Ferie e permessi");
  absencesSheet.columns = [
    { header: "Dipendente", key: "name", width: 28 },
    { header: "Tipo", key: "type", width: 14 },
    { header: "Dal", key: "startDate", width: 14 },
    { header: "Al", key: "endDate", width: 14 },
    { header: "Ore", key: "hours", width: 10 },
    { header: "Note", key: "note", width: 40 },
  ];
  absencesSheet.getRow(1).font = { bold: true };
  absences.forEach((a) =>
    absencesSheet.addRow({
      name: userNameById.get(a.userId) ?? "",
      type: a.type,
      startDate: a.startDate.toISOString().slice(0, 10),
      endDate: a.endDate.toISOString().slice(0, 10),
      hours: a.hours ?? "",
      note: a.note ?? "",
    })
  );

  const buffer = await workbook.xlsx.writeBuffer();

  return new NextResponse(buffer, {
    status: 200,
    headers: {
      "Content-Type": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      "Content-Disposition": `attachment; filename="report-ore-${new Date().toISOString().slice(0, 10)}.xlsx"`,
    },
  });
}
