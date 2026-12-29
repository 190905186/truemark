import { NextResponse } from "next/server";
import { parseScanPayload } from "@/lib/hash";
import { verifySerial } from "@/lib/ledger";

export const dynamic = "force-dynamic";

export async function GET(
  request: Request,
  context: { params: Promise<{ serial: string }> },
) {
  try {
    const { serial } = await context.params;
    const source = new URL(request.url).searchParams.get("source") || "web";
    const result = await verifySerial(parseScanPayload(decodeURIComponent(serial)), source);
    return NextResponse.json(result);
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Verification failed" },
      { status: 500 },
    );
  }
}
