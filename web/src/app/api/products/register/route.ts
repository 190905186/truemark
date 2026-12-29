import { NextResponse } from "next/server";
import { ROLE_KEYS, type RoleId } from "@/lib/config";
import { registerProduct } from "@/lib/ledger";
import type { ProductMetadata } from "@/lib/types";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as {
      role: RoleId;
      serial: string;
      metadata: ProductMetadata;
    };
    if (!ROLE_KEYS[body.role] || body.role === "admin" || body.role === "harbor" || body.role === "citymart") {
      return NextResponse.json({ error: "Only manufacturers can register products" }, { status: 403 });
    }
    const serial = body.serial.trim().toUpperCase();
    const result = await registerProduct({ ...body, serial });
    return NextResponse.json(result);
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Registration failed" },
      { status: 400 },
    );
  }
}
