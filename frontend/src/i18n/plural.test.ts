import { describe, it, expect } from 'vitest';
import i18n from './config';

describe('car count', () => {
  it.each([
    ['en', 1, '1 car'],
    ['en', 0, '0 cars'],
    ['en', 2, '2 cars'],
    ['fr', 0, '0 voiture'],
    ['fr', 1, '1 voiture'],
    ['fr', 2, '2 voitures'],
    ['de', 1, '1 Auto'],
    ['de', 2, '2 Autos'],
  ])('%s %i', (lng, count, expected) => {
    expect(i18n.t('recommendations.carCount', { lng, count, formatted: String(count) })).toBe(expected);
  });

  it('has the same keys in all three languages', () => {
    const keys = (lng: string) => {
      const walk = (o: object, path: string): string[] =>
        Object.entries(o).flatMap(([k, v]) =>
          typeof v === 'object' ? walk(v as object, `${path}${k}.`) : [`${path}${k}`],
        );
      return walk(i18n.getResourceBundle(lng, 'translation'), '').sort();
    };
    expect(keys('fr')).toEqual(keys('en'));
    expect(keys('de')).toEqual(keys('en'));
  });
});
