import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { timeEntrySchema } from "@/lib/validators";
import { combineDateTime, computeHours } from "@/lib/timeEntry";

export async function GET(req: NextRequest) {
  const session = await auth();
  if (!session) return NextResponse.json({ error: "Non autenticato" }, { status: 401 });

  const { searchParams } = new URL(req.url);
  const from = searchParams.get("from");
  const to = searchParams.get("to");

  const entries = await prisma.timeEntry.findMany({
    where: {
      userId: session.user.id,
      ...(from || to
        ? {
            date: {
              ...(from ? { gte: new Date(from) } : {}),
              ...(to ? { lte: new Date(to) } : {}),
            },
          }
        : {}),
    },
    orderBy: { date: "desc" },
  });

  return NextResponse.json(entries);
}

export async function POST(req: NextRequest) {
  const session = await auth();
  if (!session) return NextResponse.json({ error: "Non autenticato" }, { status: 401 });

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

  const entry = await prisma.timeEntry.create({
    data: {
      userId: session.user.id,
      date: new Date(date),
      checkIn: checkInDate,
      checkOut: checkOutDate,
      hours: computeHours(checkInDate, checkOutDate),
      note: note ?? null,
    },
  });

  return NextResponse.json(entry, { status: 201 });
}
