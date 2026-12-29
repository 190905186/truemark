"use client";

import { useRouter } from "next/navigation";
import { Scanner } from "@/components/Scanner";
import { VerifyForm } from "@/components/VerifyForm";

export default function VerifyPage() {
  const router = useRouter();

  return (
    <main className="mx-auto grid max-w-6xl gap-6 px-5 py-10 lg:grid-cols-2">
      <section className="panel rounded-3xl p-6">
        <p className="text-xs uppercase tracking-[0.22em] text-muted">Manual check</p>
        <h1 className="mt-2 text-3xl font-semibold">Verify a serial</h1>
        <p className="mt-3 text-sm leading-6 text-muted">
          Type a serial, paste a QR payload, or scan with the camera. Demo codes: TM-NL-1001, TM-VX-2045, FAKE-0000.
        </p>
        <div className="mt-6">
          <VerifyForm />
        </div>
      </section>
      <section className="panel rounded-3xl p-6">
        <p className="text-xs uppercase tracking-[0.22em] text-muted">Camera</p>
        <h2 className="mt-2 text-2xl font-semibold">Scan QR or barcode</h2>
        <div className="mt-5">
          <Scanner onScan={(serial) => router.push(`/verify/${encodeURIComponent(serial)}`)} />
        </div>
      </section>
    </main>
  );
}
