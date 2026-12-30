import { beforeEach, describe, it, expect, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import CarDetail from './CarDetail';
import { getVehicle } from '../services/vehicles.api';

vi.mock('react-i18next', () => ({ useTranslation: () => ({ t: (key: string) => key }) }));
vi.mock('../services/vehicles.api');

const car = {
  id: 5,
  condition: 'used',
  price: 50000,
  isAvailable: true,
  year: 2020,
  mileageKm: 32000,
  fuelType: 'petrol',
  transmission: 'manual',
  model: { name: 'wallyscar', brand: { name: 'Wallyscar' } },
  market: { code: 'tn' },
};

function open() {
  render(
    <MemoryRouter initialEntries={['/car/5']}>
      <Routes>
        <Route path="/car/:id" element={<CarDetail />} />
      </Routes>
    </MemoryRouter>,
  );
}

describe('CarDetail', () => {
  beforeEach(() => {
    cleanup();
    localStorage.clear();
    sessionStorage.clear();
    vi.mocked(getVehicle).mockReset();
    vi.mocked(getVehicle).mockResolvedValue(car as never);
  });

  it('names the car once, also in the page title, and translates its specs', async () => {
    open();

    const heading = await screen.findByRole('heading', { level: 1 });
    expect(heading.textContent).toBe('Wallyscar');
    // Set just after the heading appears
    await waitFor(() => expect(document.title).toBe('Wallyscar · CarAdvisor'));
    expect(screen.getByText('fuelTypes.petrol')).toBeTruthy();
    expect(screen.queryByText('carDetail.unlisted')).toBeNull();
    expect(screen.getByText('home.transmissionManual')).toBeTruthy();
  });

  it('adds the car to the favourites and to the comparison', async () => {
    open();
    const favorite = await screen.findByRole('button', { name: 'vehicle.favorite' });
    const compare = screen.getByRole('button', { name: 'vehicle.compare' });
    expect(favorite.getAttribute('aria-pressed')).toBe('false');
    expect(compare.getAttribute('aria-pressed')).toBe('false');

    fireEvent.click(favorite);
    fireEvent.click(compare);

    expect(favorite.getAttribute('aria-pressed')).toBe('true');
    expect(compare.getAttribute('aria-pressed')).toBe('true');
    expect(localStorage.getItem('ca_favorites')).toBe('[5]');
    expect(sessionStorage.getItem('ca_compare')).toBe('[5]');
  });

  it('says when a car is no longer listed, and no longer offers to save or compare it', async () => {
    vi.mocked(getVehicle).mockResolvedValue({ ...car, isAvailable: false } as never);

    open();

    expect(await screen.findByText('carDetail.unlisted')).toBeTruthy();
    expect(screen.queryByRole('button', { name: 'vehicle.favorite' })).toBeNull();
    expect(screen.queryByRole('button', { name: 'vehicle.compare' })).toBeNull();
  });

  it.each([
    [404, 'carDetail.notFound'],
    [429, 'errors.tooManyRequests'],
    [500, 'errors.generic'],
  ])('translates a failure with status %i', async (status, key) => {
    vi.mocked(getVehicle).mockRejectedValue({ response: { status } });

    open();

    expect(await screen.findByText(key)).toBeTruthy();
  });
});
