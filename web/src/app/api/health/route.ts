import { NextResponse } from "next/server";
import { ledgerSnapshot } from "@/lib/ledger";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const snapshot = await ledgerSnapshot();
    return NextResponse.json({ ok: true, ...snapshot });
  } catch (error) {
    return NextResponse.json(
      { ok: false, error: error instanceof Error ? error.message : "Ledger unavailable" },
      { status: 503 },
    );
  }
}
