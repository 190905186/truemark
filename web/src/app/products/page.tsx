import Link from "next/link";
import { ProductArt } from "@/components/ProductArt";
import { listCatalog } from "@/lib/ledger";

export const dynamic = "force-dynamic";

export default async function ProductsPage() {
  try {
    const products = await listCatalog();
    return (
      <main className="mx-auto max-w-6xl px-5 py-10">
        <p className="stamp">Registered units</p>
        <h1 className="mt-2 text-3xl font-semibold">Catalog on the ledger</h1>
        <div className="mt-8 grid gap-4 md:grid-cols-2">
          {products.map((product) => (
            <Link key={product.serial} href={`/verify/${product.serial}`} className="panel flex gap-4 rounded-3xl p-5">
              <ProductArt kind={product.image} />
              <div>
                <p className="font-mono text-sm text-muted">{product.serial}</p>
                <h2 className="text-xl font-semibold">{product.name}</h2>
                <p className="text-sm text-muted">
                  {product.brand} · {product.status}
                </p>
                <img
                  src={`/api/qr/${product.serial}`}
                  alt=""
                  className="mt-3 h-24 w-24 rounded-lg border border-ink/10"
                />
              </div>
            </Link>
          ))}
        </div>
      </main>
    );
  } catch (error) {
    return (
      <main className="mx-auto max-w-3xl px-5 py-10">
        <div className="panel rounded-3xl p-6">
          <h1 className="text-2xl font-semibold">Catalog unavailable</h1>
          <p className="mt-3 text-sm text-muted">{error instanceof Error ? error.message : "Start the chain first."}</p>
        </div>
      </main>
    );
  }
}
