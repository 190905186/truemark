export function ProductArt({ kind }: { kind: string }) {
  if (kind === "serum") {
    return (
      <svg viewBox="0 0 160 160" className="h-28 w-28" aria-hidden>
        <rect x="58" y="18" width="44" height="18" rx="4" fill="#8a6230" />
        <rect x="50" y="36" width="60" height="96" rx="16" fill="#f4efe4" stroke="#1b1712" />
        <rect x="62" y="70" width="36" height="42" rx="6" fill="#d7b06a" />
        <text x="80" y="96" textAnchor="middle" fontSize="11" fill="#1b1712">
          C
        </text>
      </svg>
    );
  }

  return (
    <svg viewBox="0 0 160 160" className="h-28 w-28" aria-hidden>
      <ellipse cx="52" cy="78" rx="22" ry="30" fill="#1b1712" />
      <ellipse cx="108" cy="78" rx="22" ry="30" fill="#1b1712" />
      <path d="M52 50c18-22 38-22 56 0" fill="none" stroke="#b6843d" strokeWidth="8" />
      <circle cx="52" cy="78" r="8" fill="#d7b06a" />
      <circle cx="108" cy="78" r="8" fill="#d7b06a" />
    </svg>
  );
}
