import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import type { InterfaceAbi } from "ethers";
import { sharedDir } from "./config";
import type { ProductMetadata } from "./types";

export type DeploymentFile = {
  address: string;
  chainId: number;
  rpcUrl: string;
  abi: InterfaceAbi;
  roles: Record<string, string>;
};

export type ScanRecord = {
  serial: string;
  verdict: string;
  source: string;
  at: string;
};

async function readJson<T>(file: string, fallback: T): Promise<T> {
  try {
    const raw = await readFile(path.join(sharedDir(), file), "utf8");
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

async function writeJson(file: string, value: unknown) {
  await mkdir(sharedDir(), { recursive: true });
  await writeFile(path.join(sharedDir(), file), JSON.stringify(value, null, 2));
}

export async function readDeployment() {
  const deployment = await readJson<DeploymentFile | null>("deployment.json", null);
  if (!deployment?.address) {
    throw new Error("Ledger is not deployed yet. Start the chain and run the seed script.");
  }
  return deployment;
}

export async function readMetadataMap() {
  return readJson<Record<string, ProductMetadata>>("metadata.json", {});
}

export async function writeMetadata(serial: string, metadata: ProductMetadata) {
  const map = await readMetadataMap();
  map[serial] = metadata;
  await writeJson("metadata.json", map);
}

export async function readScans() {
  return readJson<ScanRecord[]>("scans.json", []);
}

export async function appendScan(record: ScanRecord) {
  const scans = await readScans();
  scans.unshift(record);
  await writeJson("scans.json", scans.slice(0, 200));
  return scans.filter((scan) => scan.serial === record.serial).length;
}
