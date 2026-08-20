import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { absenceSchema } from "@/lib/validators";
import { sendMail } from "@/lib/mailer";

export async function GET(req: NextRequest) {
  const session = await auth();
  if (!session) return NextResponse.json({ error: "Non autenticato" }, { status: 401 });

  const { searchParams } = new URL(req.url);
  const isAdmin = session.user.role === "ADMIN";
  const scopeAll = isAdmin && searchParams.get("all") === "true";

  const status = searchParams.get("status");
  const userId = searchParams.get("userId");
  const from = searchParams.get("from");
  const to = searchParams.get("to");

  const absences = await prisma.absence.findMany({
    where: {
      ...(scopeAll ? {} : { userId: session.user.id }),
      ...(scopeAll && userId ? { userId } : {}),
      ...(status ? { status: status as "PENDING" | "APPROVED" | "REJECTED" } : {}),
      ...(from || to
        ? {
            startDate: {
              ...(from ? { gte: new Date(from) } : {}),
              ...(to ? { lte: new Date(to) } : {}),
            },
          }
        : {}),
    },
    include: scopeAll ? { user: { select: { name: true, email: true } } } : undefined,
    orderBy: { startDate: "desc" },
  });

  return NextResponse.json(absences);
}

export async function POST(req: NextRequest) {
  const session = await auth();
  if (!session) return NextResponse.json({ error: "Non autenticato" }, { status: 401 });

  const body = await req.json();
  const parsed = absenceSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });
  }

  const { type, startDate, endDate, hours, note } = parsed.data;

  if (new Date(endDate) < new Date(startDate)) {
    return NextResponse.json(
      { error: "La data di fine non può precedere la data di inizio." },
      { status: 400 }
    );
  }

  const absence = await prisma.absence.create({
    data: {
      userId: session.user.id,
      type,
      startDate: new Date(startDate),
      endDate: new Date(endDate),
      hours: hours ?? null,
      note: note ?? null,
    },
  });

  const adminEmail = process.env.NOTIFY_ADMIN_EMAIL;
  if (adminEmail) {
    await sendMail({
      to: adminEmail,
      subject: `Nuova richiesta ${type.toLowerCase()} da ${session.user.name}`,
      text: `${session.user.name} ha richiesto ${type} dal ${startDate} al ${endDate}.${
        note ? `\nNote: ${note}` : ""
      }`,
    });
  }

  return NextResponse.json(absence, { status: 201 });
}
