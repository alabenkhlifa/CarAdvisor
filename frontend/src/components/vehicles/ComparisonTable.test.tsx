import { describe, it, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import ComparisonTable from './ComparisonTable';
import type { Vehicle } from '@shared/types';

vi.mock('react-i18next', () => ({
  useTranslation: () => ({ t: (key: string) => key }),
}));

describe('ComparisonTable body type', () => {
  it("shows the car's own type, or else the model's", () => {
    const car = (id: number, bodyType: string | null, modelType: string) =>
      ({ id, price: 1, mileageKm: null, bodyType, model: { bodyType: modelType } }) as unknown as Vehicle;

    render(<ComparisonTable vehicles={[car(1, 'wagon', 'sedan'), car(2, null, 'suv')]} />);

    expect(screen.getByText('bodyTypes.wagon')).toBeTruthy();
    expect(screen.getByText('bodyTypes.suv')).toBeTruthy();
    expect(screen.queryByText('bodyTypes.sedan')).toBeNull();
  });
});

describe('ComparisonTable', () => {
  const car = (id: number, price: number, market: string) =>
    ({
      id,
      price,
      mileageKm: null,
      fuelType: 'diesel',
      transmission: 'automatic',
      horsepower: 100,
      market: { code: market },
      model: { bodyType: 'suv', name: 'kia', brand: { name: 'Kia' } },
    }) as unknown as Vehicle;
  // The mark beside the best value is the only icon in a price cell
  const best = (container: HTMLElement) => container.querySelectorAll('td svg').length;

  it('marks the best price within one currency only', () => {
    expect(best(render(<ComparisonTable vehicles={[car(1, 10, 'tn'), car(2, 20, 'tn')]} />).container)).toBe(1);
    expect(best(render(<ComparisonTable vehicles={[car(1, 10, 'tn'), car(2, 20, 'de')]} />).container)).toBe(0);
  });

  it('translates its values and names the car once', () => {
    const { container } = render(<ComparisonTable vehicles={[car(1, 10, 'tn'), car(2, 20, 'tn')]} />);

    for (const text of ['bodyTypes.suv', 'fuelTypes.diesel', 'home.transmissionAutomatic', 'units.horsepower']) {
      expect(container.textContent).toContain(text);
    }
    expect(container.querySelector('th p')!.textContent).toBe('Kia');
  });
});
