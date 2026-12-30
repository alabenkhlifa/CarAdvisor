import { beforeEach, describe, it, expect, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter, Route, Routes, useLocation, useNavigate } from 'react-router-dom';
import Recommendations from './Recommendations';
import CarDetail from './CarDetail';
import { getVehicle, recommendVehicles } from '../services/vehicles.api';
import { getBrands, getModels } from '../services/brands.api';

vi.mock('react-i18next', () => ({
  useTranslation: () => ({ t: (key: string) => key }),
}));
vi.mock('../services/vehicles.api');
vi.mock('../services/brands.api');

const car = {
  id: 5,
  condition: 'used',
  moreImageUrls: [],
  price: 50000,
  year: null,
  mileageKm: null,
  horsepower: null,
  cvFiscal: null,
  fuelType: 'petrol',
  transmission: 'manual',
  model: { name: 'Q3', brand: { name: 'Audi' } },
  market: { code: 'tn' },
};
const results = '/recommendations?sort=price_asc&page=3&brand=2&model=7';

function Probe() {
  const { pathname, search } = useLocation();
  const navigate = useNavigate();
  return (
    <>
      <output data-testid="url">{pathname + search}</output>
      <button onClick={() => navigate(-1)}>browser back</button>
    </>
  );
}

function openApp(path: string) {
  render(
    <MemoryRouter initialEntries={[path]}>
      <Probe />
      <Routes>
        <Route path="/recommendations" element={<Recommendations />} />
        <Route path="/car/:id" element={<CarDetail />} />
      </Routes>
    </MemoryRouter>,
  );
}

const url = () => screen.getByTestId('url').textContent;
const lastRequest = () => vi.mocked(recommendVehicles).mock.calls.slice(-1)[0][0];

beforeEach(() => {
  cleanup();
  localStorage.clear();
  sessionStorage.clear();
  localStorage.setItem('ca_market', 'tn');
  window.scrollTo = vi.fn() as typeof window.scrollTo;
  window.scrollY = 0;
  vi.mocked(recommendVehicles).mockReset();
  vi.mocked(recommendVehicles).mockResolvedValue({
    data: [car] as never,
    total: 90,
    page: 1,
    limit: 9,
    totalPages: 10,
  });
  vi.mocked(getVehicle).mockResolvedValue(car as never);
  vi.mocked(getBrands).mockResolvedValue([{ id: 2, name: 'Audi' }] as never);
  vi.mocked(getModels).mockResolvedValue([{ id: 7, name: 'Q3' }] as never);
});

describe('Recommendations filters', () => {
  it('asks for every chosen body type', async () => {
    localStorage.setItem('ca_preferences', JSON.stringify({ bodyTypes: ['suv', 'sedan'] }));

    openApp('/recommendations');
    await screen.findByText('Audi Q3');

    expect(lastRequest().bodyType).toEqual(['suv', 'sedan']);
    expect(vi.mocked(getBrands).mock.calls.slice(-1)[0][1]?.bodyType).toEqual(['suv', 'sedan']);
  });

  it('ignores a body type the market does not offer', async () => {
    localStorage.setItem('ca_market', 'de');
    localStorage.setItem('ca_preferences', JSON.stringify({ bodyTypes: ['pickup'] }));

    openApp('/recommendations?brand=2');
    await screen.findByText('Audi Q3');

    expect(lastRequest().bodyType).toBeUndefined();
    expect(vi.mocked(getBrands).mock.calls.slice(-1)[0][1]?.bodyType).toEqual([]);
    expect(vi.mocked(getModels).mock.calls.slice(-1)[0][1]?.bodyType).toEqual([]);
  });

  it.each([
    [undefined, {}, {}],
    [
      [10000, 200000],
      { minPrice: 10000, maxPrice: 200000, openMin: true, openMax: true },
      {},
    ],
    [
      [20000, 200000],
      { minPrice: 20000, maxPrice: 200000, openMin: false, openMax: true },
      { minPrice: 20000 },
    ],
    [
      [10000, 90000],
      { minPrice: 10000, maxPrice: 90000, openMin: true, openMax: false },
      { maxPrice: 90000 },
    ],
  ])('limits only the sides moved off the ends: %j', async (budget, recommend, lists) => {
    if (budget) localStorage.setItem('ca_preferences', JSON.stringify({ budgets: { tn: budget } }));

    openApp('/recommendations');
    await screen.findByText('Audi Q3');

    const { minPrice, maxPrice, openMin, openMax } = lastRequest();
    expect(JSON.parse(JSON.stringify({ minPrice, maxPrice, openMin, openMax }))).toEqual(recommend);
    const listed = vi.mocked(getBrands).mock.calls.slice(-1)[0][1]!;
    expect(
      JSON.parse(JSON.stringify({ minPrice: listed.minPrice, maxPrice: listed.maxPrice })),
    ).toEqual(lists);
  });

  it('shows a plain message when there are too many requests', async () => {
    vi.mocked(recommendVehicles).mockRejectedValue(
      Object.assign(new Error('Request failed with status code 429'), { response: { status: 429 } }),
    );

    openApp('/recommendations');

    expect(await screen.findByText('errors.tooManyRequests')).toBeTruthy();
    expect(screen.queryByText(/status code/)).toBeNull();
  });
});

describe('Recommendations page change', () => {
  it('starts the new page at the top', async () => {
    openApp('/recommendations');
    await screen.findByText('Audi Q3');
    window.scrollY = 900;

    fireEvent.click(screen.getByRole('button', { name: 'recommendations.next' }));

    await waitFor(() => expect(url()).toBe('/recommendations?page=2'));
    expect(window.scrollTo).toHaveBeenCalledWith({ top: 0, behavior: 'instant' });
  });
});

describe('Recommendations filter chips', () => {
  it('stay when nothing is found, and removing one returns to page 1', async () => {
    localStorage.setItem('ca_preferences', JSON.stringify({ fuelType: 'electric' }));
    vi.mocked(recommendVehicles).mockResolvedValue({ data: [], total: 0, page: 1, limit: 9, totalPages: 0 });
    openApp('/recommendations?page=3&sort=price_asc');

    fireEvent.click(await screen.findByRole('button', { name: /filters.remove/ }));

    await waitFor(() => expect(url()).toBe('/recommendations?sort=price_asc'));
    await waitFor(() => expect(lastRequest().fuelType).toBeUndefined());
    expect(vi.mocked(getBrands).mock.calls.slice(-1)[0][1]?.fuelType).toBeUndefined();
  });

  it('names a model-less entry as such in the model list', async () => {
    vi.mocked(getBrands).mockResolvedValue([{ id: 2, name: 'Audi' }] as never);
    vi.mocked(getModels).mockResolvedValue([{ id: 7, name: 'audi' }] as never);

    openApp('/recommendations?brand=2&model=7');

    expect(await screen.findByRole('button', { name: 'recommendations.modelUnspecified' })).toBeTruthy();
  });
});

describe('Recommendations place', () => {
  it('reads page, sort, brand and model from the address', async () => {
    openApp(results);
    await screen.findByRole('button', { name: 'Q3' });

    expect(lastRequest()).toMatchObject({ sort: 'price_asc', page: 3, brandId: 2, modelId: 7 });
  });

  it('goes back to page 1 and every model when the brand changes', async () => {
    openApp(results);
    fireEvent.keyDown(await screen.findByRole('button', { name: 'Audi' }), { key: 'ArrowDown' });
    fireEvent.click(screen.getByRole('option', { name: 'recommendations.allBrands' }));

    await waitFor(() => expect(url()).toBe('/recommendations?sort=price_asc'));
  });

  it.each(['carDetail.backToResults', 'browser back'])(
    'returns to the same place with %s',
    async (back) => {
      openApp(results);
      await screen.findByText('Audi Q3');
      window.scrollY = 640;
      fireEvent.scroll(window);

      fireEvent.click(screen.getByRole('link', { name: 'vehicle.viewDetails' }));
      await screen.findByText('carDetail.specs');
      window.scrollY = 0;
      fireEvent.click(screen.getByText(back));

      await screen.findByText('Audi Q3');
      expect(url()).toBe(results);
      expect(window.scrollTo).toHaveBeenCalledWith({ top: 640, behavior: 'instant' });
    },
  );

  it('links to the results from a car opened directly', async () => {
    openApp('/car/5');

    const link = await screen.findByRole('link', { name: 'carDetail.backToResults' });
    fireEvent.click(link);

    await waitFor(() => expect(url()).toBe('/recommendations'));
  });
});
