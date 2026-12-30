/** The ends of the budget slider in each market's currency */
export const budgetRanges: Record<string, { min: number; max: number; step: number }> = {
  tn: { min: 10000, max: 200000, step: 5000 },
  de: { min: 5000, max: 80000, step: 1000 },
};

/**
 * A saved budget as sent to the recommendations. A handle left at its end means
 * no limit on that side; the number still goes along, for scoring the matches.
 */
export function budgetRequest(market: string, saved?: [number, number]) {
  const range = budgetRanges[market];
  if (!saved || !range) return {};
  return {
    minPrice: Math.max(saved[0], range.min),
    maxPrice: Math.min(saved[1], range.max),
    openMin: saved[0] <= range.min,
    openMax: saved[1] >= range.max,
  };
}

/** Only the limits that filter, for the brand and model lists */
export function budgetLimits(market: string, saved?: [number, number]) {
  const { minPrice, maxPrice, openMin, openMax } = budgetRequest(market, saved);
  return {
    minPrice: openMin ? undefined : minPrice,
    maxPrice: openMax ? undefined : maxPrice,
  };
}
