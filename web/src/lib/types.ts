export type ProductStatus = "unknown" | "active" | "recalled" | "destroyed";
export type Verdict = "authentic" | "counterfeit" | "recalled" | "destroyed" | "tampered";

export type ProductMetadata = {
  name: string;
  brand: string;
  sku: string;
  batch: string;
  category: string;
  manufacturedAt: string;
  origin: string;
  description: string;
  image: string;
};

export type HistoryEvent = {
  serial: string;
  kind: string;
  actor: string;
  to: string;
  location: string;
  dataHash: string;
  timestamp: number;
  blockNumber: number;
};

export type VerificationResult = {
  serial: string;
  verdict: Verdict;
  reason: string;
  product: {
    exists: boolean;
    serial: string;
    manufacturer: string;
    manufacturerName: string;
    manufacturerCountry: string;
    metadataHash: string;
    status: ProductStatus;
    currentHolder: string;
    registeredAt: number;
    eventCount: number;
  } | null;
  metadata: ProductMetadata | null;
  metadataMatches: boolean;
  history: HistoryEvent[];
  scanCount: number;
  ledgerAddress: string;
  chainId: number;
};

export type CatalogItem = ProductMetadata & {
  serial: string;
  status: ProductStatus;
  currentHolder: string;
};
