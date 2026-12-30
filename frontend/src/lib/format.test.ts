import { describe, it, expect } from 'vitest';
import { formatMileage, formatPrice } from './format';

// Intl separates digit groups with no-break spaces
const plain = (text: string) => text.replace(/\s/g, ' ');

describe('formatPrice', () => {
  it.each([
    [75000, 'tn', false, '75 000 DT'],
    ['75000.00', 'tn', false, '75 000 DT'],
    [200000, 'tn', true, '200 000+ DT'],
    [43150, 'de', false, '43.150 €'],
    [80000, 'de', true, '80.000+ €'],
  ])('%s in %s (and more: %s) is %s', (price, market, orMore, expected) => {
    expect(plain(formatPrice(price as number, market, { orMore }))).toBe(expected);
  });
});

describe('formatMileage', () => {
  it.each([
    ['en', '32,000 km'],
    ['fr', '32 000 km'],
    ['de', '32.000 km'],
  ])('follows the language: %s', (language, expected) => {
    expect(plain(formatMileage(32000, language))).toBe(expected);
  });
});
