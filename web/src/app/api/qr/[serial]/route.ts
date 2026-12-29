import { NextResponse } from "next/server";
import QRCode from "qrcode";
import { publicAppUrl } from "@/lib/config";
import { parseScanPayload } from "@/lib/hash";

export const dynamic = "force-dynamic";

export async function GET(
  _request: Request,
  context: { params: Promise<{ serial: string }> },
) {
  const { serial } = await context.params;
  const code = parseScanPayload(decodeURIComponent(serial));
  const payload = `${publicAppUrl()}/verify/${code}`;
  const png = await QRCode.toBuffer(payload, {
    type: "png",
    width: 480,
    margin: 1,
    color: { dark: "#1b1712", light: "#f4efe4" },
  });
  return new NextResponse(new Uint8Array(png), {
    headers: {
      "Content-Type": "image/png",
      "Cache-Control": "no-store",
    },
  });
}
