import { ledgerSnapshot } from "@/lib/ledger";

export const dynamic = "force-dynamic";

export default async function LedgerPage() {
  try {
    const snapshot = await ledgerSnapshot();
    return (
      <main className="mx-auto max-w-6xl space-y-6 px-5 py-10">
        <div>
          <p className="stamp">Local chain</p>
          <h1 className="mt-2 text-3xl font-semibold">Ledger explorer</h1>
        </div>
        <section className="grid gap-4 md:grid-cols-4">
          {[
            ["Contract", snapshot.address],
            ["Chain ID", String(snapshot.chainId)],
            ["Block", String(snapshot.blockNumber)],
            ["Products", String(snapshot.productCount)],
          ].map(([label, value]) => (
            <div key={label} className="panel rounded-3xl p-4">
              <p className="text-xs uppercase tracking-[0.18em] text-muted">{label}</p>
              <p className="mt-2 break-all font-mono text-sm">{value}</p>
            </div>
          ))}
        </section>
        <section className="panel rounded-3xl p-6">
          <h2 className="text-xl font-semibold">Manufacturers</h2>
          <ul className="mt-4 space-y-3 text-sm">
            {snapshot.manufacturers.map((maker: { account: string; name: string; country: string }) => (
              <li key={maker.account} className="flex flex-wrap justify-between gap-2 border-b border-ink/10 pb-3">
                <span>
                  {maker.name} · {maker.country}
                </span>
                <span className="font-mono text-xs text-muted">{maker.account}</span>
              </li>
            ))}
          </ul>
        </section>
        <section className="panel rounded-3xl p-6">
          <h2 className="text-xl font-semibold">Recent scans</h2>
          <ul className="mt-4 space-y-2 text-sm">
            {snapshot.recentScans.length === 0 ? <li className="text-muted">No scans yet.</li> : null}
            {snapshot.recentScans.map((scan: { serial: string; verdict: string; source: string; at: string }) => (
              <li key={`${scan.at}-${scan.serial}`} className="flex justify-between gap-3">
                <span className="font-mono">{scan.serial}</span>
                <span>
                  {scan.verdict} · {scan.source}
                </span>
              </li>
            ))}
          </ul>
        </section>
      </main>
    );
  } catch (error) {
    return (
      <main className="mx-auto max-w-3xl px-5 py-10">
        <div className="panel rounded-3xl p-6">
          <h1 className="text-2xl font-semibold">Ledger unavailable</h1>
          <p className="mt-3 text-sm text-muted">{error instanceof Error ? error.message : "Start the chain first."}</p>
        </div>
      </main>
    );
  }
}
