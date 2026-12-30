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

describe('VehicleCard', () => {
  it('names a model-less car once and tells whether it is a favourite', () => {
    const vehicle = {
      id: 1,
      condition: 'used',
      price: 50000,
      imageUrl: 'https://photo/a.jpg',
      model: { name: 'wallyscar', brand: { name: 'Wallyscar' } },
    } as unknown as Vehicle;
    render(
      <MemoryRouter>
        <VehicleCard
          vehicle={vehicle}
          isCompareSelected={false}
          isAiSelected={false}
          isFavorite
          onCompareToggle={() => {}}
          onAiSelectToggle={() => {}}
          onFavoriteToggle={() => {}}
        />
      </MemoryRouter>,
    );

    expect(screen.getByRole('heading').textContent).toBe('Wallyscar');
    expect(screen.getByRole('img', { name: 'Wallyscar' })).toBeTruthy();
    expect(screen.getByRole('button', { name: 'vehicle.favorite' }).getAttribute('aria-pressed')).toBe('true');
  });
});

describe('VehicleCard posted date', () => {
  const card = (listedAt: string | null) =>
    render(
      <MemoryRouter>
        <VehicleCard
          vehicle={
            {
              id: 1,
              condition: 'used',
              price: 50000,
              listedAt,
              model: { name: 'Q3', brand: { name: 'Audi' } },
            } as unknown as Vehicle
          }
          isCompareSelected={false}
          isAiSelected={false}
          isFavorite={false}
          onCompareToggle={() => {}}
          onAiSelectToggle={() => {}}
          onFavoriteToggle={() => {}}
        />
      </MemoryRouter>,
    );

  it('tells when the ad was posted', () => {
    card('2026-12-07T15:31:23.000Z');
    expect(screen.getByText('vehicle.posted').getAttribute('datetime')).toBe('2026-12-07T15:31:23.000Z');
  });

  it('says nothing when the ad has no date', () => {
    card(null);
    expect(screen.queryByText('vehicle.posted')).toBeNull();
  });
});

describe('VehicleCard source', () => {
  it.each([
    ['tn-9annas-1', 'https://www.tayara.tn/item/abc/', 'tayara.tn'],
    ['tn-9annas-1', 'https://www.automobile.tn/fr/occasion/kia/rio/1', 'automobile.tn'],
    ['tn-9annas-1', 'http://www.tunisie-annonce.com/DetailsAnnonceAuto.asp?cod_ann=1', 'tunisie-annonce.com'],
    ['tn-9annas-1', 'https://9annas.tn/details/tunis/auto-moto-1/kia-rio-1', '9annas.tn'],
    ['tn-new-1', 'https://www.automobile.tn/fr/neuf/kia/rio', 'automobile.tn'],
  ])('%s at %s is from %s', (sourceId, sourceUrl, label) => {
    const vehicle = {
      id: 1,
      condition: 'used',
      price: 50000,
      sourceId,
      sourceUrl,
      model: { name: 'Rio', brand: { name: 'Kia' } },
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

    expect(screen.getByText(label)).toBeTruthy();
  });
});
