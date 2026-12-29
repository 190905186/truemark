import { NextResponse } from "next/server";
import { ROLE_KEYS, type RoleId } from "@/lib/config";
import { checkpointProduct } from "@/lib/ledger";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as { role: RoleId; serial: string; location: string };
    if (!ROLE_KEYS[body.role]) {
      return NextResponse.json({ error: "Unknown role" }, { status: 400 });
    }
    const result = await checkpointProduct({
      ...body,
      serial: body.serial.trim().toUpperCase(),
    });
    return NextResponse.json(result);
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Checkpoint failed" },
      { status: 400 },
    );
  }
}
