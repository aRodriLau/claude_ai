import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { timeEntrySchema } from "@/lib/validators";
import { combineDateTime, computeHours } from "@/lib/timeEntry";

async function getOwnedEntry(id: string, userId: string, isAdmin: boolean) {
  const entry = await prisma.timeEntry.findUnique({ where: { id } });
  if (!entry) return null;
  if (!isAdmin && entry.userId !== userId) return null;
  return entry;
}

export async function PUT(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const session = await auth();
  if (!session) return NextResponse.json({ error: "Non autenticato" }, { status: 401 });

  const { id } = await params;
  const isAdmin = session.user.role === "ADMIN";
  const existing = await getOwnedEntry(id, session.user.id, isAdmin);
  if (!existing) return NextResponse.json({ error: "Non trovato" }, { status: 404 });

  const body = await req.json();
  const parsed = timeEntrySchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });
  }

  const { date, checkIn, checkOut, note } = parsed.data;
  const checkInDate = combineDateTime(date, checkIn);
  const checkOutDate = checkOut ? combineDateTime(date, checkOut) : null;

  if (checkOutDate && checkOutDate <= checkInDate) {
    return NextResponse.json(
      { error: "L'orario di uscita deve essere successivo a quello di entrata." },
      { status: 400 }
    );
  }

  const updated = await prisma.timeEntry.update({
    where: { id },
    data: {
      date: new Date(date),
      checkIn: checkInDate,
      checkOut: checkOutDate,
      hours: computeHours(checkInDate, checkOutDate),
      note: note ?? null,
    },
  });

  return NextResponse.json(updated);
}

export async function DELETE(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const session = await auth();
  if (!session) return NextResponse.json({ error: "Non autenticato" }, { status: 401 });

  const { id } = await params;
  const isAdmin = session.user.role === "ADMIN";
  const existing = await getOwnedEntry(id, session.user.id, isAdmin);
  if (!existing) return NextResponse.json({ error: "Non trovato" }, { status: 404 });

  await prisma.timeEntry.delete({ where: { id } });

  return NextResponse.json({ ok: true });
}
