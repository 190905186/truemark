import { keccak256, toUtf8Bytes } from "ethers";

export function canonical(value: unknown): string {
  if (Array.isArray(value)) {
    return `[${value.map(canonical).join(",")}]`;
  }
  if (value && typeof value === "object") {
    return `{${Object.keys(value as Record<string, unknown>)
      .sort()
      .map((key) => `${JSON.stringify(key)}:${canonical((value as Record<string, unknown>)[key])}`)
      .join(",")}}`;
  }
  return JSON.stringify(value);
}

export function metadataHash(metadata: unknown): string {
  return keccak256(toUtf8Bytes(canonical(metadata)));
}

export function parseScanPayload(raw: string): string {
  const value = raw.trim();
  const fromUrl = value.match(/\/verify\/([A-Za-z0-9._-]+)/i);
  if (fromUrl) return fromUrl[1].toUpperCase();
  if (value.toUpperCase().startsWith("TRUEMARK:")) {
    return value.slice(9).trim().toUpperCase();
  }
  return value.toUpperCase();
}
