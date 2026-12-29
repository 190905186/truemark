import Link from "next/link";
import { ProductArt } from "@/components/ProductArt";
import { StatusBadge } from "@/components/StatusBadge";
import { parseScanPayload } from "@/lib/hash";
import { verifySerial } from "@/lib/ledger";

export const dynamic = "force-dynamic";

export default async function VerifyResultPage({
  params,
}: {
  params: Promise<{ serial: string }>;
}) {
  const { serial: raw } = await params;
  const serial = parseScanPayload(decodeURIComponent(raw));

  try {
    const result = await verifySerial(serial, "web");
    return (
      <main className="mx-auto max-w-6xl space-y-6 px-5 py-10">
        <div className="panel rounded-3xl p-6">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div>
              <p className="text-xs uppercase tracking-[0.22em] text-muted">Verification result</p>
              <h1 className="mt-2 font-mono text-3xl">{result.serial}</h1>
              <p className="mt-3 max-w-2xl text-sm leading-6 text-muted">{result.reason}</p>
            </div>
            <StatusBadge verdict={result.verdict} />
          </div>
        </div>

        <div className="grid gap-6 lg:grid-cols-[0.9fr_1.1fr]">
          <section className="panel rounded-3xl p-6">
            {result.metadata ? (
              <div className="flex gap-4">
                <ProductArt kind={result.metadata.image} />
                <div>
                  <h2 className="text-2xl font-semibold">{result.metadata.name}</h2>
                  <p className="text-sm text-muted">
                    {result.metadata.brand} · {result.metadata.sku}
                  </p>
                  <p className="mt-3 text-sm leading-6">{result.metadata.description}</p>
                </div>
              </div>
            ) : (
              <p>No product record is stored for this serial.</p>
            )}
            <dl className="mt-6 grid grid-cols-2 gap-3 text-sm">
              <div>
                <dt className="text-muted">Manufacturer</dt>
                <dd>{result.product?.manufacturerName || "—"}</dd>
              </div>
              <div>
                <dt className="text-muted">Status</dt>
                <dd>{result.product?.status || "unregistered"}</dd>
              </div>
              <div>
                <dt className="text-muted">Batch</dt>
                <dd>{result.metadata?.batch || "—"}</dd>
              </div>
              <div>
                <dt className="text-muted">Origin</dt>
                <dd>{result.metadata?.origin || "—"}</dd>
              </div>
              <div className="col-span-2">
                <dt className="text-muted">On-chain metadata hash</dt>
                <dd className="break-all font-mono text-xs">{result.product?.metadataHash || "—"}</dd>
              </div>
              <div>
                <dt className="text-muted">Hash match</dt>
                <dd>{result.metadataMatches ? "Yes" : "No"}</dd>
              </div>
              <div>
                <dt className="text-muted">Times scanned</dt>
                <dd>{result.scanCount}</dd>
              </div>
            </dl>
            {result.product ? (
              <img
                src={`/api/qr/${result.serial}`}
                alt={`QR code for ${result.serial}`}
                className="mt-6 h-40 w-40 rounded-xl border border-ink/10 bg-paper"
              />
            ) : null}
          </section>

          <section className="panel rounded-3xl p-6">
            <h2 className="text-xl font-semibold">Ledger journey</h2>
            <ol className="mt-5 space-y-4">
              {result.history.length === 0 ? (
                <li className="text-sm text-muted">No on-chain events for this serial.</li>
              ) : (
                result.history.map((event, index) => (
                  <li key={`${event.blockNumber}-${index}`} className="border-l-2 border-brass pl-4">
                    <p className="font-medium">{event.kind}</p>
                    <p className="text-sm text-muted">
                      {event.location || "No location recorded"} · block {event.blockNumber}
                    </p>
                    <p className="font-mono text-xs text-muted">{event.actor}</p>
                  </li>
                ))
              )}
            </ol>
            <p className="mt-6 text-xs text-muted">
              Contract {result.ledgerAddress} · chain {result.chainId}
            </p>
            <Link href="/verify" className="mt-4 inline-block text-sm underline">
              Check another code
            </Link>
          </section>
        </div>
      </main>
    );
  } catch (error) {
    return (
      <main className="mx-auto max-w-3xl px-5 py-10">
        <div className="panel rounded-3xl p-6">
          <h1 className="text-2xl font-semibold">Ledger unavailable</h1>
          <p className="mt-3 text-sm text-muted">
            {error instanceof Error ? error.message : "Could not reach the chain."}
          </p>
        </div>
      </main>
    );
  }
}
