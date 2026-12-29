import { Contract, JsonRpcProvider, NonceManager, Wallet, keccak256, toUtf8Bytes } from "ethers";
import { ROLE_KEYS, rpcUrl, type RoleId } from "./config";
import { metadataHash } from "./hash";
import { appendScan, readDeployment, readMetadataMap, readScans, writeMetadata } from "./store";
import type {
  CatalogItem,
  HistoryEvent,
  ProductMetadata,
  ProductStatus,
  VerificationResult,
} from "./types";

const STATUS: ProductStatus[] = ["unknown", "active", "recalled", "destroyed"];
const KINDS = ["Registered", "CustodyTransferred", "Checkpoint", "Recalled", "Destroyed"];

async function getContract() {
  const deployment = await readDeployment();
  const provider = new JsonRpcProvider(rpcUrl());
  const contract = new Contract(deployment.address, deployment.abi, provider);
  return { deployment, provider, contract };
}

function signer(role: RoleId, provider: JsonRpcProvider) {
  return new NonceManager(new Wallet(ROLE_KEYS[role], provider));
}

function writable(contract: Contract, wallet: NonceManager) {
  return contract.connect(wallet) as Contract;
}

function statusOf(value: bigint | number): ProductStatus {
  return STATUS[Number(value)] || "unknown";
}

export async function verifySerial(serial: string, source = "web"): Promise<VerificationResult> {
  const { deployment, contract } = await getContract();
  const metadataMap = await readMetadataMap();
  const product = await contract.getProduct(serial);
  const historyRaw = product.exists ? await contract.getHistory(serial) : [];
  const manufacturer = product.exists
    ? await contract.getManufacturer(product.manufacturer)
    : null;
  const metadata = metadataMap[serial] || null;
  const computed = metadata ? metadataHash(metadata) : null;
  const metadataMatches = Boolean(product.exists && computed && computed === product.metadataHash);

  let verdict: VerificationResult["verdict"] = "counterfeit";
  let reason = "This serial is not on the TrueMark ledger. Treat the item as counterfeit.";

  if (product.exists && !metadataMatches) {
    verdict = "tampered";
    reason = "The serial exists on-chain, but the off-chain product record does not match the registered hash.";
  } else if (product.exists && statusOf(product.status) === "recalled") {
    verdict = "recalled";
    reason = "This unit was recalled by the manufacturer. Do not sell or use it.";
  } else if (product.exists && statusOf(product.status) === "destroyed") {
    verdict = "destroyed";
    reason = "This unit was marked destroyed on the ledger.";
  } else if (product.exists && metadataMatches) {
    verdict = "authentic";
    reason = "Serial, manufacturer, and metadata hash all match the ledger.";
  }

  const scanCount = await appendScan({
    serial,
    verdict,
    source,
    at: new Date().toISOString(),
  });

  const history: HistoryEvent[] = historyRaw.map((event: {
    serial: string;
    kind: bigint;
    actor: string;
    to: string;
    location: string;
    dataHash: string;
    timestamp: bigint;
    blockNumber: bigint;
  }) => ({
    serial: event.serial,
    kind: KINDS[Number(event.kind)] || "Unknown",
    actor: event.actor,
    to: event.to,
    location: event.location,
    dataHash: event.dataHash,
    timestamp: Number(event.timestamp),
    blockNumber: Number(event.blockNumber),
  }));

  return {
    serial,
    verdict,
    reason,
    product: product.exists
      ? {
          exists: true,
          serial: product.serial,
          manufacturer: product.manufacturer,
          manufacturerName: manufacturer?.name || "Unknown manufacturer",
          manufacturerCountry: manufacturer?.country || "",
          metadataHash: product.metadataHash,
          status: statusOf(product.status),
          currentHolder: product.currentHolder,
          registeredAt: Number(product.registeredAt),
          eventCount: Number(product.eventCount),
        }
      : null,
    metadata,
    metadataMatches,
    history,
    scanCount,
    ledgerAddress: deployment.address,
    chainId: deployment.chainId,
  };
}

export async function listCatalog(): Promise<CatalogItem[]> {
  const { contract } = await getContract();
  const metadataMap = await readMetadataMap();
  const serials: string[] = await contract.listSerials();
  const items: CatalogItem[] = [];

  for (const serial of serials) {
    const product = await contract.getProduct(serial);
    const metadata = metadataMap[serial];
    if (!metadata) continue;
    items.push({
      serial,
      ...metadata,
      status: statusOf(product.status),
      currentHolder: product.currentHolder,
    });
  }

  return items;
}

export async function ledgerSnapshot() {
  const { deployment, provider, contract } = await getContract();
  const blockNumber = await provider.getBlockNumber();
  const productCount = Number(await contract.productCount());
  const manufacturerCount = Number(await contract.manufacturerCount());
  const serials: string[] = await contract.listSerials();
  const scans = await readScans();

  const manufacturers = [];
  for (let i = 0; i < manufacturerCount; i++) {
    const account = await contract.manufacturerAt(i);
    const info = await contract.getManufacturer(account);
    manufacturers.push({
      account,
      name: info.name,
      country: info.country,
      registeredAt: Number(info.registeredAt),
    });
  }

  return {
    address: deployment.address,
    chainId: deployment.chainId,
    blockNumber,
    productCount,
    manufacturerCount,
    serials,
    manufacturers,
    recentScans: scans.slice(0, 12),
    roles: deployment.roles,
  };
}

export async function registerProduct(input: {
  role: RoleId;
  serial: string;
  metadata: ProductMetadata;
}) {
  const { provider, contract } = await getContract();
  const wallet = signer(input.role, provider);
  const hash = metadataHash(input.metadata);
  const tx = await writable(contract, wallet).registerProduct(input.serial, hash);
  const receipt = await tx.wait();
  await writeMetadata(input.serial, input.metadata);
  return { hash: receipt?.hash || tx.hash, serial: input.serial };
}

export async function transferProduct(input: {
  role: RoleId;
  serial: string;
  toRole: RoleId;
  location: string;
}) {
  const { deployment, provider, contract } = await getContract();
  const wallet = signer(input.role, provider);
  const to = deployment.roles[input.toRole];
  if (!to) throw new Error("Unknown recipient role");
  const tx = await writable(contract, wallet).transferCustody(
    input.serial,
    to,
    input.location,
    keccak256(toUtf8Bytes(input.location)),
  );
  const receipt = await tx.wait();
  return { hash: receipt?.hash || tx.hash };
}

export async function checkpointProduct(input: { role: RoleId; serial: string; location: string }) {
  const { provider, contract } = await getContract();
  const wallet = signer(input.role, provider);
  const tx = await writable(contract, wallet).recordCheckpoint(
    input.serial,
    input.location,
    keccak256(toUtf8Bytes(input.location)),
  );
  const receipt = await tx.wait();
  return { hash: receipt?.hash || tx.hash };
}

export async function recallSerial(input: { role: RoleId; serial: string }) {
  const { provider, contract } = await getContract();
  const wallet = signer(input.role, provider);
  const tx = await writable(contract, wallet).recallProduct(input.serial);
  const receipt = await tx.wait();
  return { hash: receipt?.hash || tx.hash };
}
