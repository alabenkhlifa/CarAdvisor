import { beforeEach, describe, it, expect, vi } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import Favorites from './Favorites';
import { getVehiclesByIds } from '../services/vehicles.api';

vi.mock('react-i18next', () => ({
  useTranslation: () => ({ t: (key: string) => key }),
}));
vi.mock('../services/vehicles.api');

const car = (id: number, name: string) => ({
  id,
  condition: 'used',
  price: 1000,
  model: { name, brand: { name: 'Audi' } },
});

function openFavorites(ids?: number[]) {
  if (ids) localStorage.setItem('ca_favorites', JSON.stringify(ids));
  render(
    <MemoryRouter>
      <Favorites />
    </MemoryRouter>,
  );
}

describe('Favorites page', () => {
  beforeEach(() => {
    cleanup();
    localStorage.clear();
    window.scrollTo = vi.fn() as typeof window.scrollTo;
    vi.mocked(getVehiclesByIds).mockReset();
  });

  it('lists the saved cars and drops one when its heart is removed', async () => {
    vi.mocked(getVehiclesByIds).mockResolvedValue([car(1, 'Q3'), car(2, 'A4')] as never);
    openFavorites([1, 2, 404]);

    await screen.findByText('Audi Q3');
    expect(getVehiclesByIds).toHaveBeenCalledWith([1, 2, 404]);
    fireEvent.click(screen.getAllByRole('button', { name: 'vehicle.favorite' })[0]);

    expect(screen.queryByText('Audi Q3')).toBeNull();
    expect(screen.getByText('Audi A4')).toBeTruthy();
    expect(JSON.parse(localStorage.getItem('ca_favorites')!)).toEqual([2, 404]);
  });

  it('offers to search when nothing is saved', () => {
    openFavorites();

    expect(screen.getByText('favorites.empty')).toBeTruthy();
    expect(screen.getByRole('link', { name: 'home.findCars' }).getAttribute('href')).toBe('/home');
    expect(getVehiclesByIds).not.toHaveBeenCalled();
  });

  it('is empty when no saved car is still listed', async () => {
    vi.mocked(getVehiclesByIds).mockResolvedValue([]);
    openFavorites([404]);

    expect(await screen.findByText('favorites.empty')).toBeTruthy();
  });
});
