import { NextResponse } from "next/server";
import { ledgerSnapshot } from "@/lib/ledger";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    return NextResponse.json(await ledgerSnapshot());
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Unable to read ledger" },
      { status: 500 },
    );
  }
}
