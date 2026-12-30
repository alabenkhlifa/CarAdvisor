const MAX_REAL_PRICE_TND = 1_000_000;

/**
 * 9annas sellers often type something else in the price field: their phone
 * number (cut to its first five digits), filler such as 12345, or the mileage.
 */
export function isFakePrice(price: number, mileageKm: number | null): boolean {
  if (price >= MAX_REAL_PRICE_TND) return true;
  if (price === mileageKm) return true;
  return isFiller(price) || isPhoneNumberStart(price);
}

function isFiller(price: number): boolean {
  const digits = String(price);
  if (digits.length < 4) return false;
  return /^(\d)\1+$/.test(digits) || /^(\d{3})\1$/.test(digits) || '123456789'.startsWith(digits);
}

/** Tunisian mobile numbers start with 2, 4, 5 or 9; real prices end in 00, 90, 95, 98 or 99. */
function isPhoneNumberStart(price: number): boolean {
  return /^[2459]\d{4}$/.test(String(price)) && !/(00|90|95|98|99)$/.test(String(price));
}
