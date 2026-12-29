import type { Verdict } from "@/lib/types";

const styles: Record<Verdict, string> = {
  authentic: "bg-good text-white",
  counterfeit: "bg-bad text-white",
  recalled: "bg-warn text-white",
  destroyed: "bg-ink text-paper",
  tampered: "bg-bad text-white",
};

export function StatusBadge({ verdict }: { verdict: Verdict }) {
  return (
    <span className={`inline-flex rounded-full px-3 py-1 text-xs font-semibold uppercase tracking-[0.18em] ${styles[verdict]}`}>
      {verdict}
    </span>
  );
}
