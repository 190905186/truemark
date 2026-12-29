import { NextResponse } from "next/server";
import { listCatalog } from "@/lib/ledger";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const products = await listCatalog();
    return NextResponse.json({ products });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Unable to load products" },
      { status: 500 },
    );
  }
}
