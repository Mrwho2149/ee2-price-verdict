// Price verdict, per currency: median of the cheapest listings priced in
// that currency, compared with the user's limit for that currency.
// Custom addition, not part of upstream Exiled Exchange 2.

/** Default green limit for listings priced in Exalted Orbs. */
export const KEEP_EXALTED = 10;
/** Default green limit for listings priced in Divine Orbs. */
export const VALUABLE_DIVINE = 1;
/** Default green limit for listings priced in Chaos Orbs. */
export const KEEP_CHAOS = 1;
/** How many of the cheapest listings in that currency the median is taken from. */
export const SAMPLE_SIZE = 5;
/** Fewer listings than this: show the price but flag it as uncertain. */
export const MIN_SAMPLES = 3;

/** Currencies shown, in order: trade tag, label, default green limit. */
export const VERDICT_CURRENCIES: Array<{ id: string; name: string; def: number }> = [
  { id: "exalted", name: "Exalted", def: KEEP_EXALTED },
  { id: "chaos", name: "Chaos", def: KEEP_CHAOS },
  { id: "divine", name: "Divine", def: VALUABLE_DIVINE },
  { id: "annul", name: "Annulment", def: 1 },
  { id: "vaal", name: "Vaal", def: 5 },
  { id: "chance", name: "Chance", def: 1 },
  { id: "mirror", name: "Mirror", def: 1 },
];

/** Extra fields kept in the price-check widget config (not in upstream types). */
export interface VerdictConfig {
  verdictLimits?: Record<string, number>;
  verdictKeepExalted?: number;
  verdictValuableDivine?: number;
  verdictKeepChaos?: number;
}

/** Green limit for a currency from the widget config (with older fields as fallback). */
export function verdictLimit(
  w: VerdictConfig | undefined,
  id: string,
): number {
  const def = VERDICT_CURRENCIES.find((c) => c.id === id)?.def ?? 1;
  const candidates = [
    w?.verdictLimits?.[id],
    id === "exalted" ? w?.verdictKeepExalted : undefined,
    id === "divine" ? w?.verdictValuableDivine : undefined,
    id === "chaos" ? w?.verdictKeepChaos : undefined,
  ];
  for (const c of candidates) {
    const n = Number(c);
    if (c != null && n > 0) return n;
  }
  return def;
}

export type Verdict = "keep" | "skip";

export interface VerdictListing {
  priceAmount: number;
  priceCurrency: string;
  gone?: boolean;
}

export interface CurrencyVerdict {
  /** Median price in this currency. */
  median: number;
  samples: number;
  verdict: Verdict;
  uncertain: boolean;
}

export function median(values: number[]): number {
  const sorted = [...values].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  return sorted.length % 2
    ? sorted[mid]
    : (sorted[mid - 1] + sorted[mid]) / 2;
}

/**
 * Looks only at listings priced in `currency` (e.g. "exalted" or "divine"),
 * cheapest first, and compares their median with `limit`.
 * Returns undefined when there is no listing in that currency.
 */
export function computeCurrencyVerdict(
  listings: Array<VerdictListing | undefined | null>,
  currency: string,
  limit: number,
): CurrencyVerdict | undefined {
  const values: number[] = [];
  for (const listing of listings) {
    if (!listing || listing.gone) continue;
    if (listing.priceCurrency !== currency) continue;
    if (!listing.priceAmount || listing.priceAmount <= 0) continue;
    values.push(listing.priceAmount);
    if (values.length >= SAMPLE_SIZE) break;
  }
  if (!values.length) return undefined;

  const m = median(values);
  return {
    median: m,
    samples: values.length,
    verdict: m >= limit ? "keep" : "skip",
    uncertain: values.length < MIN_SAMPLES,
  };
}

export function formatAmount(value: number): string {
  return String(value >= 10 ? Math.round(value) : Math.round(value * 10) / 10);
}
