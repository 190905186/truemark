export type Verdict = "authentic" | "counterfeit" | "recalled" | "destroyed" | "tampered";

export type VerificationResult = {
  serial: string;
  verdict: Verdict;
  reason: string;
  product: {
    manufacturerName: string;
    status: string;
    metadataHash: string;
  } | null;
  metadata: {
    name: string;
    brand: string;
    batch: string;
    origin: string;
    description: string;
  } | null;
  history: Array<{
    kind: string;
    location: string;
    blockNumber: number;
  }>;
  scanCount: number;
};

export function parseScanPayload(raw: string): string {
  const value = raw.trim();
  const fromUrl = value.match(/\/verify\/([A-Za-z0-9._-]+)/i);
  if (fromUrl) return fromUrl[1].toUpperCase();
  if (value.toUpperCase().startsWith("TRUEMARK:")) {
    return value.slice(9).trim().toUpperCase();
  }
  return value.toUpperCase();
}

export async function verifySerial(apiUrl: string, serial: string): Promise<VerificationResult> {
  const response = await fetch(`${apiUrl.replace(/\/$/, "")}/api/verify/${encodeURIComponent(serial)}?source=mobile`);
  const json = await response.json();
  if (!response.ok) {
    throw new Error(json.error || "Verification failed");
  }
  return json as VerificationResult;
}
