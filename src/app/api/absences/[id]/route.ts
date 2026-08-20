import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { absenceSchema, absenceStatusSchema } from "@/lib/validators";
import { sendMail } from "@/lib/mailer";

export async function PUT(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const session = await auth();
  if (!session) return NextResponse.json({ error: "Non autenticato" }, { status: 401 });

  const { id } = await params;
  const isAdmin = session.user.role === "ADMIN";

  const existing = await prisma.absence.findUnique({
    where: { id },
    include: { user: true },
  });
  if (!existing) return NextResponse.json({ error: "Non trovato" }, { status: 404 });

  const body = await req.json();

  // Admin: approva/rifiuta
  const statusParsed = absenceStatusSchema.safeParse(body);
  if (isAdmin && statusParsed.success) {
    const updated = await prisma.absence.update({
      where: { id },
      data: {
        status: statusParsed.data.status,
        reviewedBy: session.user.id,
        reviewedAt: new Date(),
      },
    });

    await sendMail({
      to: existing.user.email,
      subject: `Richiesta ${existing.type.toLowerCase()} ${
        statusParsed.data.status === "APPROVED" ? "approvata" : "rifiutata"
      }`,
      text: `La tua richiesta di ${existing.type} dal ${existing.startDate.toDateString()} al ${existing.endDate.toDateString()} è stata ${
        statusParsed.data.status === "APPROVED" ? "approvata" : "rifiutata"
      }.`,
    });

    return NextResponse.json(updated);
  }

  // Proprietario: modifica se ancora in attesa
  if (existing.userId !== session.user.id && !isAdmin) {
    return NextResponse.json({ error: "Non autorizzato" }, { status: 403 });
  }
  if (existing.status !== "PENDING") {
    return NextResponse.json(
      { error: "Non è possibile modificare una richiesta già gestita." },
      { status: 400 }
    );
  }

  const parsed = absenceSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });
  }

  const updated = await prisma.absence.update({
    where: { id },
    data: {
      type: parsed.data.type,
      startDate: new Date(parsed.data.startDate),
      endDate: new Date(parsed.data.endDate),
      hours: parsed.data.hours ?? null,
      note: parsed.data.note ?? null,
    },
  });

  return NextResponse.json(updated);
}

export async function DELETE(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const session = await auth();
  if (!session) return NextResponse.json({ error: "Non autenticato" }, { status: 401 });

  const { id } = await params;
  const isAdmin = session.user.role === "ADMIN";

  const existing = await prisma.absence.findUnique({ where: { id } });
  if (!existing) return NextResponse.json({ error: "Non trovato" }, { status: 404 });

  if (existing.userId !== session.user.id && !isAdmin) {
    return NextResponse.json({ error: "Non autorizzato" }, { status: 403 });
  }
  if (!isAdmin && existing.status !== "PENDING") {
    return NextResponse.json(
      { error: "Non è possibile eliminare una richiesta già gestita." },
      { status: 400 }
    );
  }

  await prisma.absence.delete({ where: { id } });

  return NextResponse.json({ ok: true });
}
