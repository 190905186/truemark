"use client";

import { Html5Qrcode } from "html5-qrcode";
import { useEffect, useRef, useState } from "react";
import { parseScanPayload } from "@/lib/hash";

export function Scanner({ onScan }: { onScan: (serial: string) => void }) {
  const regionId = "truemark-scanner";
  const scannerRef = useRef<Html5Qrcode | null>(null);
  const [error, setError] = useState("");
  const [active, setActive] = useState(false);

  useEffect(() => {
    return () => {
      scannerRef.current?.stop().catch(() => undefined);
    };
  }, []);

  async function start() {
    setError("");
    try {
      const scanner = new Html5Qrcode(regionId);
      scannerRef.current = scanner;
      await scanner.start(
        { facingMode: "environment" },
        { fps: 8, qrbox: { width: 240, height: 240 } },
        (decoded) => {
          onScan(parseScanPayload(decoded));
          scanner.stop().catch(() => undefined);
          setActive(false);
        },
        () => undefined,
      );
      setActive(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Camera unavailable");
    }
  }

  async function stop() {
    await scannerRef.current?.stop().catch(() => undefined);
    setActive(false);
  }

  return (
    <div className="space-y-3">
      <div id={regionId} className="overflow-hidden rounded-2xl bg-ink/90 min-h-48" />
      <div className="flex gap-3">
        {!active ? (
          <button type="button" onClick={start} className="rounded-xl bg-brass px-4 py-2 text-sm font-semibold text-ink">
            Open camera
          </button>
        ) : (
          <button type="button" onClick={stop} className="rounded-xl border border-ink/20 px-4 py-2 text-sm">
            Stop camera
          </button>
        )}
      </div>
      {error ? <p className="text-sm text-bad">{error}. You can still type the serial.</p> : null}
    </div>
  );
}
