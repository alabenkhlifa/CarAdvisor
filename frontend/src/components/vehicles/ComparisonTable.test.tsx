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

    expect(screen.getByText('wagon')).toBeTruthy();
    expect(screen.getByText('suv')).toBeTruthy();
    expect(screen.queryByText('sedan')).toBeNull();
  });
});
