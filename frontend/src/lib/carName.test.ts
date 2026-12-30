import { describe, it, expect } from 'vitest';
import { carName, hasNoModel } from './carName';
import type { Vehicle } from '@shared/types';

const car = (brand: string, model: string) =>
  ({ model: { name: model, brand: { name: brand } } }) as unknown as Vehicle;

describe('carName', () => {
  it('shows the brand once when the ad named no model', () => {
    expect(carName(car('Wallyscar', 'wallyscar'))).toBe('Wallyscar');
    expect(carName(car('Peugeot', '208'))).toBe('Peugeot 208');
    expect(hasNoModel('Kia', 'KIA')).toBe(true);
    expect(hasNoModel('Kia', 'Kia Rio')).toBe(false);
  });
});
