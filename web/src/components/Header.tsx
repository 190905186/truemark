import Link from "next/link";

const links = [
  { href: "/verify", label: "Verify" },
  { href: "/products", label: "Catalog" },
  { href: "/manufacturer", label: "Manufacturer" },
  { href: "/ledger", label: "Ledger" },
];

export function Header() {
  return (
    <header className="border-b border-white/10">
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-6 px-5 py-4">
        <Link href="/" className="flex items-center gap-3">
          <span className="grid h-9 w-9 place-items-center rounded-full border border-brass text-brass-2">
            TM
          </span>
          <span>
            <span className="block text-sm tracking-[0.28em] text-brass-2">TRUEMARK</span>
            <span className="block text-xs text-white/55">QR + blockchain ledger</span>
          </span>
        </Link>
        <nav className="flex flex-wrap items-center gap-4 text-sm text-white/75">
          {links.map((link) => (
            <Link key={link.href} href={link.href} className="hover:text-brass-2">
              {link.label}
            </Link>
          ))}
        </nav>
      </div>
    </header>
  );
}
