import { spawn } from "node:child_process";

const node = spawn("npx", ["hardhat", "node", "--hostname", "0.0.0.0", "--port", "8545"], {
  stdio: "inherit",
  shell: true,
});

async function waitForRpc() {
  for (let i = 0; i < 40; i++) {
    try {
      const response = await fetch("http://127.0.0.1:8545", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ jsonrpc: "2.0", id: 1, method: "eth_blockNumber", params: [] }),
      });
      const json = await response.json();
      if (json.result) return;
    } catch {
      // Node is still starting.
    }
    await new Promise((resolve) => setTimeout(resolve, 1000));
  }
  throw new Error("Hardhat node failed to start");
}

try {
  await waitForRpc();
  const seed = spawn("node", ["scripts/deploy-and-seed.mjs"], { stdio: "inherit", shell: true });
  const code = await new Promise((resolve) => seed.on("exit", resolve));
  if (code !== 0) {
    node.kill();
    process.exit(code ?? 1);
  }
  console.log("Ledger ready");
} catch (error) {
  console.error(error);
  node.kill();
  process.exit(1);
}

node.on("exit", (code) => process.exit(code ?? 0));
