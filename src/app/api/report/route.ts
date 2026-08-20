import { NextRequest, NextResponse } from "next/server";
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

  const report = await buildReport({ from, to, userId });

  return NextResponse.json(report);
}
