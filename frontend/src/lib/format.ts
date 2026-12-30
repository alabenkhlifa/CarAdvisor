/** Prices are written the way each market writes them, whatever the language */
const priceFormats: Record<string, { locale: string; currency: string }> = {
  tn: { locale: 'fr-TN', currency: 'TND' },
  de: { locale: 'de-DE', currency: 'EUR' },
};

export function formatPrice(price: number, market: string, { orMore = false } = {}): string {
  const { locale, currency } = priceFormats[market] ?? priceFormats.tn;
  const parts = new Intl.NumberFormat(locale, {
    style: 'currency',
    currency,
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).formatToParts(Number(price));
  const lastDigits = parts.map((p) => p.type).lastIndexOf('integer');
  return parts.map((p, i) => (orMore && i === lastDigits ? `${p.value}+` : p.value)).join('');
}

export function formatNumber(value: number, language = 'en'): string {
  return new Intl.NumberFormat(language).format(value);
}

export function formatMileage(km: number, language?: string): string {
  return `${formatNumber(km, language)} km`;
}
