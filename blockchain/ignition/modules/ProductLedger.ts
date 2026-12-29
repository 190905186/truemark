import { buildModule } from "@nomicfoundation/hardhat-ignition/modules";

export default buildModule("ProductLedgerModule", (m) => {
  const ledger = m.contract("ProductLedger");
  return { ledger };
});
