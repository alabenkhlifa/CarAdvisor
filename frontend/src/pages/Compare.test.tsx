import { beforeEach, describe, it, expect, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter, Route, Routes, useLocation, useNavigate } from 'react-router-dom';
import Compare from './Compare';
import CompareBar from '../components/vehicles/CompareBar';
import { compareVehicles } from '../services/vehicles.api';

vi.mock('react-i18next', () => ({
  useTranslation: () => ({ t: (key: string) => key }),
}));
vi.mock('../services/vehicles.api');

const car = (id: number) => ({ id, price: 1, mileageKm: null, model: { name: `car${id}`, brand: { name: 'Audi' } } });
const results = '/recommendations?page=3';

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

const url = () => screen.getByTestId('url').textContent;
const removeFirst = () => fireEvent.click(screen.getAllByRole('button', { name: 'compare.remove' })[0]);
const backLink = () => screen.getByRole('link', { name: 'carDetail.backToResults' });

function openApp(path: string) {
  render(
    <MemoryRouter initialEntries={[path]}>
      <Probe />
      <Routes>
        <Route path="/recommendations" element={<CompareBar ids={[1, 2, 3]} />} />
        <Route path="/compare" element={<Compare />} />
      </Routes>
    </MemoryRouter>,
  );
}

async function compareFromResults() {
  openApp(results);
  fireEvent.click(screen.getByRole('button', { name: /recommendations.compareButton/ }));
  await screen.findByText('Audi car1');
}

describe('Compare page', () => {
  beforeEach(() => {
    cleanup();
    vi.mocked(compareVehicles).mockReset();
    vi.mocked(compareVehicles).mockImplementation(async (ids) => ids.map(car) as never);
  });

  it.each(['link', 'browser'])('goes back to the same results by %s after a removal', async (how) => {
    await compareFromResults();
    removeFirst();
    await waitFor(() => expect(url()).toBe('/compare?ids=2%2C3'));
    await screen.findByText('Audi car2');

    fireEvent.click(how === 'link' ? backLink() : screen.getByText('browser back'));

    await waitFor(() => expect(url()).toBe(results));
  });

  it('returns to the results when too few cars are left', async () => {
    await compareFromResults();
    removeFirst();
    await screen.findByText('Audi car2');
    removeFirst();

    await waitFor(() => expect(url()).toBe(results));
  });

  it('links to the results when opened directly', async () => {
    openApp('/compare?ids=1,2');
    await screen.findByText('Audi car1');

    fireEvent.click(backLink());

    await waitFor(() => expect(url()).toBe('/recommendations'));
  });
});

describe('Compare failure', () => {
  it('is told in a translated message, not the raw error', async () => {
    vi.mocked(compareVehicles).mockRejectedValue(new Error('Network Error'));

    openApp('/compare?ids=1,2');

    expect(await screen.findByText('errors.generic')).toBeTruthy();
    expect(screen.queryByText('Network Error')).toBeNull();
  });
});
