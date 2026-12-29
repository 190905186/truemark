import { readFileSync, writeFileSync, mkdirSync, existsSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { ContractFactory, JsonRpcProvider, NonceManager, Wallet, keccak256, toUtf8Bytes } from "ethers";

const __dirname = dirname(fileURLToPath(import.meta.url));
const root = resolve(__dirname, "..");
const sharedDir = process.env.SHARED_DIR || resolve(root, "..", "shared");
const rpcUrl = process.env.RPC_URL || "http://127.0.0.1:8545";

const KEYS = {
  admin: "0xac0974bec39a17e36ba4a6b4d238ff944bacb478cbed5efcae784d7bf4f2ff80",
  northline: "0x59c6995e998f97a5a0044966f0945389dc9e86dae88c7a8412f4603b6b78690d",
  virex: "0x5de4111afa1a4b94908f83103eb1f1706367c2e68ca870fc3fb9a804cdab365a",
  harbor: "0x7c852118294e51e653712a81e05800f419141751be58f605c371e15141b007a6",
  citymart: "0x47e179ec197488593b187f80a00eb0da91f1b9d0b13f8733639f19c30a34926a",
};

function canonical(value) {
  if (Array.isArray(value)) {
    return `[${value.map(canonical).join(",")}]`;
  }
  if (value && typeof value === "object") {
    return `{${Object.keys(value)
      .sort()
      .map((key) => `${JSON.stringify(key)}:${canonical(value[key])}`)
      .join(",")}}`;
  }
  return JSON.stringify(value);
}

function metadataHash(metadata) {
  return keccak256(toUtf8Bytes(canonical(metadata)));
}

async function waitForRpc(provider, attempts = 40) {
  for (let i = 0; i < attempts; i++) {
    try {
      await provider.getBlockNumber();
      return;
    } catch {
      await new Promise((resolveWait) => setTimeout(resolveWait, 1000));
    }
  }
  throw new Error(`RPC not reachable at ${rpcUrl}`);
}

async function main() {
  const artifactPath = join(root, "artifacts", "contracts", "ProductLedger.sol", "ProductLedger.json");
  if (!existsSync(artifactPath)) {
    throw new Error("Compile the contract first: npx hardhat build");
  }

  const artifact = JSON.parse(readFileSync(artifactPath, "utf8"));
  const provider = new JsonRpcProvider(rpcUrl);
  await waitForRpc(provider);

  const admin = new NonceManager(new Wallet(KEYS.admin, provider));
  const northline = new NonceManager(new Wallet(KEYS.northline, provider));
  const virex = new NonceManager(new Wallet(KEYS.virex, provider));
  const harbor = new NonceManager(new Wallet(KEYS.harbor, provider));
  const citymart = new NonceManager(new Wallet(KEYS.citymart, provider));

  const factory = new ContractFactory(artifact.abi, artifact.bytecode, admin);
  const ledger = await factory.deploy();
  await ledger.waitForDeployment();
  const address = await ledger.getAddress();
  const { chainId } = await provider.getNetwork();

  await (await ledger.registerManufacturer(await northline.getAddress(), "Northline Audio", "India")).wait();
  await (await ledger.registerManufacturer(await virex.getAddress(), "Virex Labs", "India")).wait();

  const catalog = {
    "TM-NL-1001": {
      name: "Aurora Wireless Earbuds",
      brand: "Northline Audio",
      sku: "NL-AUR-01",
      batch: "B2026-11A",
      category: "Electronics",
      manufacturedAt: "2026-11-04",
      origin: "Pune, India",
      description: "Noise-cancelling earbuds with a sealed charging case and factory serial laser-etched inside the lid.",
      image: "earbuds",
    },
    "TM-NL-1002": {
      name: "Aurora Wireless Earbuds",
      brand: "Northline Audio",
      sku: "NL-AUR-01",
      batch: "B2026-11A",
      category: "Electronics",
      manufacturedAt: "2026-11-04",
      origin: "Pune, India",
      description: "Second unit from the same batch, still held at the factory for quality sampling.",
      image: "earbuds",
    },
    "TM-VX-2044": {
      name: "Virex Vitamin C Serum",
      brand: "Virex Labs",
      sku: "VX-SER-30",
      batch: "VX-26-441",
      category: "Personal care",
      manufacturedAt: "2026-10-18",
      origin: "Hyderabad, India",
      description: "30 ml vitamin C serum. Each bottle carries a unique TrueMark serial under the carton seal.",
      image: "serum",
    },
    "TM-VX-2045": {
      name: "Virex Vitamin C Serum",
      brand: "Virex Labs",
      sku: "VX-SER-30",
      batch: "VX-26-441",
      category: "Personal care",
      manufacturedAt: "2026-10-18",
      origin: "Hyderabad, India",
      description: "Unit recalled after a labeling mismatch was found during retail intake.",
      image: "serum",
    },
  };

  const northlineLedger = ledger.connect(northline);
  const virexLedger = ledger.connect(virex);

  for (const serial of ["TM-NL-1001", "TM-NL-1002"]) {
    await (await northlineLedger.registerProduct(serial, metadataHash(catalog[serial]))).wait();
  }
  for (const serial of ["TM-VX-2044", "TM-VX-2045"]) {
    await (await virexLedger.registerProduct(serial, metadataHash(catalog[serial]))).wait();
  }

  await (
    await northlineLedger.transferCustody(
      "TM-NL-1001",
      await harbor.getAddress(),
      "Pune Factory Dock",
      keccak256(toUtf8Bytes("handoff-to-harbor")),
    )
  ).wait();
  await (
    await ledger
      .connect(harbor)
      .recordCheckpoint("TM-NL-1001", "Mumbai Distribution Hub", keccak256(toUtf8Bytes("inbound-scan")))
  ).wait();
  await (
    await ledger
      .connect(harbor)
      .transferCustody(
        "TM-NL-1001",
        await citymart.getAddress(),
        "CityMart Andheri",
        keccak256(toUtf8Bytes("retail-intake")),
      )
  ).wait();

  await (
    await virexLedger.transferCustody(
      "TM-VX-2044",
      await harbor.getAddress(),
      "Hyderabad Cold Store",
      keccak256(toUtf8Bytes("serum-dispatch")),
    )
  ).wait();
  await (await virexLedger.recallProduct("TM-VX-2045")).wait();

  mkdirSync(sharedDir, { recursive: true });
  writeFileSync(
    join(sharedDir, "deployment.json"),
    JSON.stringify(
      {
        address,
        chainId: Number(chainId),
        rpcUrl,
        abi: artifact.abi,
        roles: {
          admin: await admin.getAddress(),
          northline: await northline.getAddress(),
          virex: await virex.getAddress(),
          harbor: await harbor.getAddress(),
          citymart: await citymart.getAddress(),
        },
      },
      null,
      2,
    ),
  );
  writeFileSync(join(sharedDir, "metadata.json"), JSON.stringify(catalog, null, 2));
  writeFileSync(join(sharedDir, "scans.json"), JSON.stringify([], null, 2));

  console.log(`ProductLedger deployed at ${address}`);
  console.log(`Wrote deployment artifacts to ${sharedDir}`);
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
