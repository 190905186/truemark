"use client";

import { useRouter } from "next/navigation";
import { FormEvent, useState } from "react";
import { parseScanPayload } from "@/lib/hash";

export function VerifyForm({ initial = "" }: { initial?: string }) {
  const router = useRouter();
  const [value, setValue] = useState(initial);

  function onSubmit(event: FormEvent) {
    event.preventDefault();
    const serial = parseScanPayload(value);
    if (!serial) return;
    router.push(`/verify/${encodeURIComponent(serial)}`);
  }

  return (
    <form onSubmit={onSubmit} className="flex flex-col gap-3 sm:flex-row">
      <input
        value={value}
        onChange={(event) => setValue(event.target.value)}
        placeholder="Enter serial, paste QR text, or TM-NL-1001"
        className="flex-1 rounded-xl border border-ink/15 bg-white px-4 py-3 text-ink outline-none ring-brass focus:ring-2"
      />
      <button
        type="submit"
        className="rounded-xl bg-ink px-5 py-3 text-sm font-semibold tracking-wide text-paper hover:bg-black"
      >
        Check ledger
      </button>
    </form>
  );
}
