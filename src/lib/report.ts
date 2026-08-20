import { prisma } from "@/lib/prisma";

export type ReportFilters = {
  from?: string;
  to?: string;
  userId?: string;
};

export async function buildReport({ from, to, userId }: ReportFilters) {
  const dateFilter = {
    ...(from ? { gte: new Date(from) } : {}),
    ...(to ? { lte: new Date(to) } : {}),
  };

  const users = await prisma.user.findMany({
    where: { role: "EMPLOYEE", ...(userId ? { id: userId } : {}) },
    orderBy: { name: "asc" },
    select: { id: true, name: true, email: true },
  });

  const timeEntries = await prisma.timeEntry.findMany({
    where: {
      ...(userId ? { userId } : {}),
      ...(from || to ? { date: dateFilter } : {}),
    },
    orderBy: [{ userId: "asc" }, { date: "asc" }],
  });

  const absences = await prisma.absence.findMany({
    where: {
      ...(userId ? { userId } : {}),
      status: "APPROVED",
      ...(from || to ? { startDate: dateFilter } : {}),
    },
    orderBy: [{ userId: "asc" }, { startDate: "asc" }],
  });

  const summary = users.map((user) => {
    const userEntries = timeEntries.filter((e) => e.userId === user.id);
    const totalHours = userEntries.reduce((sum, e) => sum + e.hours, 0);

    const userAbsences = absences.filter((a) => a.userId === user.id);
    const daysBetween = (a: (typeof userAbsences)[number]) =>
      Math.round((a.endDate.getTime() - a.startDate.getTime()) / 86_400_000) + 1;

    const ferieDays = userAbsences
      .filter((a) => a.type === "FERIE")
      .reduce((sum, a) => sum + daysBetween(a), 0);
    const permessoHours = userAbsences
      .filter((a) => a.type === "PERMESSO")
      .reduce((sum, a) => sum + (a.hours ?? 0), 0);
    const malattiaDays = userAbsences
      .filter((a) => a.type === "MALATTIA")
      .reduce((sum, a) => sum + daysBetween(a), 0);

    return {
      userId: user.id,
      name: user.name,
      email: user.email,
      totalHours,
      entriesCount: userEntries.length,
      ferieDays,
      permessoHours,
      malattiaDays,
    };
  });

  return { users, timeEntries, absences, summary };
}
