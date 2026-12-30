import { describe, it, expect, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import VehicleCard from './VehicleCard';
import type { Vehicle } from '@shared/types';

vi.mock('react-i18next', () => ({
  useTranslation: () => ({ t: (key: string) => key }),
}));

describe('VehicleCard photo', () => {
  it('shows the car icon when the photo fails to load', () => {
    const vehicle = {
      id: 1,
      condition: 'used',
      price: 50000,
      imageUrl: 'https://photo/dead.jpg',
      model: { name: 'Q3', brand: { name: 'Audi' } },
    } as unknown as Vehicle;
    render(
      <MemoryRouter>
        <VehicleCard
          vehicle={vehicle}
          isCompareSelected={false}
          isAiSelected={false}
          isFavorite={false}
          onCompareToggle={() => {}}
          onAiSelectToggle={() => {}}
          onFavoriteToggle={() => {}}
        />
      </MemoryRouter>,
    );
    expect(screen.queryByTestId('car-placeholder')).toBeNull();

    fireEvent.error(screen.getByRole('img', { name: 'Audi Q3' }));

    expect(screen.queryByRole('img', { name: 'Audi Q3' })).toBeNull();
    expect(screen.getByTestId('car-placeholder')).toBeTruthy();
  });
});
