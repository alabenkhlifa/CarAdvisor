import { describe, it, expect } from 'vitest';
import { formatDaysAgo, formatMileage, formatPrice } from './format';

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

describe('formatDaysAgo', () => {
  const now = new Date(2026, 11, 30, 10);

  it.each([
    [new Date(2026, 11, 30, 11), 'en', 'today'],
    [new Date(2026, 11, 30, 1), 'en', 'today'],
    [new Date(2026, 11, 29, 23), 'en', 'yesterday'],
    [new Date(2026, 11, 1), 'en', '29 days ago'],
    [new Date(2026, 10, 30), 'en', '1 month ago'],
    [new Date(2026, 7, 13), 'fr', 'il y a 4 mois'],
    [new Date(2026, 0, 1), 'en', '11 months ago'],
    [new Date(2025, 11, 30), 'de', 'vor 1 Jahr'],
    [new Date(2022, 9, 31), 'en', '4 years ago'],
  ])('%s in %s is %s', (date, language, expected) => {
    expect(plain(formatDaysAgo(date.toISOString(), language, now))).toBe(expected);
  });
});
