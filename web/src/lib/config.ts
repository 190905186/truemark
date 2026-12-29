import path from "node:path";

export const ROLE_KEYS = {
  admin: process.env.ADMIN_KEY || "0xac0974bec39a17e36ba4a6b4d238ff944bacb478cbed5efcae784d7bf4f2ff80",
  northline:
    process.env.NORTHLINE_KEY || "0x59c6995e998f97a5a0044966f0945389dc9e86dae88c7a8412f4603b6b78690d",
  virex: process.env.VIREX_KEY || "0x5de4111afa1a4b94908f83103eb1f1706367c2e68ca870fc3fb9a804cdab365a",
  harbor: process.env.HARBOR_KEY || "0x7c852118294e51e653712a81e05800f419141751be58f605c371e15141b007a6",
  citymart:
    process.env.CITYMART_KEY || "0x47e179ec197488593b187f80a00eb0da91f1b9d0b13f8733639f19c30a34926a",
} as const;

export type RoleId = keyof typeof ROLE_KEYS;

export const ROLE_LABELS: Record<RoleId, string> = {
  admin: "Ledger admin",
  northline: "Northline Audio",
  virex: "Virex Labs",
  harbor: "Harbor Distribution",
  citymart: "CityMart Retail",
};

export function rpcUrl() {
  return process.env.RPC_URL || "http://127.0.0.1:8545";
}

export function sharedDir() {
  return process.env.SHARED_DIR || path.resolve(process.cwd(), "..", "shared");
}

export function publicAppUrl() {
  return process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000";
}
