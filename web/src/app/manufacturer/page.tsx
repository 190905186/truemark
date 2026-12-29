"use client";

import { FormEvent, useState } from "react";

const roles = [
  { id: "northline", label: "Northline Audio" },
  { id: "virex", label: "Virex Labs" },
  { id: "harbor", label: "Harbor Distribution" },
  { id: "citymart", label: "CityMart Retail" },
];

export default function ManufacturerPage() {
  const [role, setRole] = useState("northline");
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);

  async function post(url: string, body: unknown) {
    setBusy(true);
    setMessage("");
    try {
      const response = await fetch(url, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      const json = await response.json();
      if (!response.ok) throw new Error(json.error || "Request failed");
      setMessage(`Recorded on chain: ${json.hash || json.serial}`);
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Request failed");
    } finally {
      setBusy(false);
    }
  }

  async function onRegister(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const serial = String(form.get("serial") || "").toUpperCase();
    await post("/api/products/register", {
      role,
      serial,
      metadata: {
        name: String(form.get("name") || ""),
        brand: String(form.get("brand") || ""),
        sku: String(form.get("sku") || ""),
        batch: String(form.get("batch") || ""),
        category: String(form.get("category") || "General"),
        manufacturedAt: String(form.get("manufacturedAt") || ""),
        origin: String(form.get("origin") || ""),
        description: String(form.get("description") || ""),
        image: String(form.get("image") || "earbuds"),
      },
    });
  }

  return (
    <main className="mx-auto max-w-6xl space-y-6 px-5 py-10">
      <div>
        <p className="stamp">Supply chain desk</p>
        <h1 className="mt-2 text-3xl font-semibold">Manufacturer and custody actions</h1>
        <p className="mt-3 max-w-2xl text-sm text-white/70">
          Demo roles sign with local Hardhat accounts. Choose a role, then register, move, checkpoint, or recall a unit.
        </p>
      </div>

      <section className="panel rounded-3xl p-6">
        <label className="text-sm text-muted">Acting as</label>
        <select
          value={role}
          onChange={(event) => setRole(event.target.value)}
          className="mt-2 w-full rounded-xl border border-ink/15 bg-white px-3 py-2"
        >
          {roles.map((item) => (
            <option key={item.id} value={item.id}>
              {item.label}
            </option>
          ))}
        </select>
      </section>

      <div className="grid gap-6 lg:grid-cols-2">
        <form onSubmit={onRegister} className="panel space-y-3 rounded-3xl p-6">
          <h2 className="text-xl font-semibold">Register a unit</h2>
          {[
            ["serial", "Serial, e.g. TM-NL-1003"],
            ["name", "Product name"],
            ["brand", "Brand"],
            ["sku", "SKU"],
            ["batch", "Batch"],
            ["category", "Category"],
            ["manufacturedAt", "Manufactured date"],
            ["origin", "Origin"],
            ["description", "Description"],
          ].map(([name, placeholder]) => (
            <input
              key={name}
              name={name}
              placeholder={placeholder}
              required
              className="w-full rounded-xl border border-ink/15 bg-white px-3 py-2"
            />
          ))}
          <select name="image" className="w-full rounded-xl border border-ink/15 bg-white px-3 py-2">
            <option value="earbuds">Earbuds artwork</option>
            <option value="serum">Serum artwork</option>
          </select>
          <button disabled={busy} className="rounded-xl bg-ink px-4 py-2 text-paper">
            Write to ledger
          </button>
        </form>

        <div className="space-y-6">
          <form
            className="panel space-y-3 rounded-3xl p-6"
            onSubmit={(event) => {
              event.preventDefault();
              const form = new FormData(event.currentTarget);
              post("/api/products/transfer", {
                role,
                serial: String(form.get("serial") || ""),
                toRole: String(form.get("toRole") || "harbor"),
                location: String(form.get("location") || ""),
              });
            }}
          >
            <h2 className="text-xl font-semibold">Transfer custody</h2>
            <input name="serial" placeholder="Serial" required className="w-full rounded-xl border border-ink/15 bg-white px-3 py-2" />
            <select name="toRole" className="w-full rounded-xl border border-ink/15 bg-white px-3 py-2">
              {roles.map((item) => (
                <option key={item.id} value={item.id}>
                  {item.label}
                </option>
              ))}
            </select>
            <input name="location" placeholder="Location" required className="w-full rounded-xl border border-ink/15 bg-white px-3 py-2" />
            <button disabled={busy} className="rounded-xl bg-ink px-4 py-2 text-paper">
              Transfer
            </button>
          </form>

          <form
            className="panel space-y-3 rounded-3xl p-6"
            onSubmit={(event) => {
              event.preventDefault();
              const form = new FormData(event.currentTarget);
              post("/api/products/checkpoint", {
                role,
                serial: String(form.get("serial") || ""),
                location: String(form.get("location") || ""),
              });
            }}
          >
            <h2 className="text-xl font-semibold">Record checkpoint</h2>
            <input name="serial" placeholder="Serial" required className="w-full rounded-xl border border-ink/15 bg-white px-3 py-2" />
            <input name="location" placeholder="Scan location" required className="w-full rounded-xl border border-ink/15 bg-white px-3 py-2" />
            <button disabled={busy} className="rounded-xl bg-ink px-4 py-2 text-paper">
              Checkpoint
            </button>
          </form>

          <form
            className="panel space-y-3 rounded-3xl p-6"
            onSubmit={(event) => {
              event.preventDefault();
              const form = new FormData(event.currentTarget);
              post("/api/products/recall", {
                role,
                serial: String(form.get("serial") || ""),
              });
            }}
          >
            <h2 className="text-xl font-semibold">Recall a unit</h2>
            <input name="serial" placeholder="Serial" required className="w-full rounded-xl border border-ink/15 bg-white px-3 py-2" />
            <button disabled={busy} className="rounded-xl bg-bad px-4 py-2 text-white">
              Recall
            </button>
          </form>
        </div>
      </div>
      {message ? <p className="panel rounded-2xl px-4 py-3 text-sm">{message}</p> : null}
    </main>
  );
}
