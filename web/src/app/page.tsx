import Link from "next/link";
import { VerifyForm } from "@/components/VerifyForm";

const samples = [
  { serial: "TM-NL-1001", label: "Authentic earbuds on a retail shelf" },
  { serial: "TM-VX-2045", label: "Recalled serum" },
  { serial: "FAKE-0000", label: "Unregistered counterfeit serial" },
];

export default function HomePage() {
  return (
    <main className="mx-auto grid max-w-6xl gap-8 px-5 py-10 lg:grid-cols-[1.15fr_0.85fr]">
      <section className="space-y-6">
        <p className="stamp">Fake product verification</p>
        <h1 className="max-w-xl text-4xl font-semibold leading-tight text-paper sm:text-5xl">
          Scan the code. Ask the ledger if the product is real.
        </h1>
        <p className="max-w-xl text-base leading-7 text-white/70">
          TrueMark binds every unit serial to a manufacturer record on a local blockchain.
          A missing serial, a recalled batch, or a tampered product file all fail closed.
        </p>
        <div className="panel rounded-3xl p-5">
          <VerifyForm />
        </div>
        <div className="flex flex-wrap gap-3">
          {samples.map((sample) => (
            <Link
              key={sample.serial}
              href={`/verify/${sample.serial}`}
              className="rounded-full border border-white/15 px-4 py-2 text-sm text-white/80 hover:border-brass hover:text-brass-2"
            >
              {sample.serial} · {sample.label}
            </Link>
          ))}
        </div>
      </section>
      <aside className="panel rounded-3xl p-6">
        <p className="text-xs uppercase tracking-[0.22em] text-muted">How a check works</p>
        <ol className="mt-5 space-y-4 text-sm leading-6">
          <li>1. The QR or barcode carries a unique unit serial.</li>
          <li>2. The app looks up that serial on the ProductLedger contract.</li>
          <li>3. Off-chain product details are hashed and compared with the on-chain record.</li>
          <li>4. Custody history shows factory, distributor, and retailer hand-offs.</li>
        </ol>
        <div className="mt-8 grid grid-cols-2 gap-3 text-sm">
          <Link href="/manufacturer" className="rounded-2xl bg-ink px-4 py-4 text-paper">
            Register a unit
          </Link>
          <Link href="/ledger" className="rounded-2xl border border-ink/15 px-4 py-4">
            Inspect the chain
          </Link>
        </div>
      </aside>
    </main>
  );
}
