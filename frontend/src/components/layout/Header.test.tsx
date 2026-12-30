import { beforeEach, describe, it, expect, vi } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import Header from './Header';
import Home from '../../pages/Home';

// Keeps the values put into a text, so that prices can be asserted
const { t } = vi.hoisted(() => ({
  t: (key: string, values?: object) => (values ? `${key} ${Object.values(values).join(' ')}` : key),
}));

vi.mock('react-i18next', () => ({
  initReactI18next: { type: '3rdParty', init: () => {} },
  useTranslation: () => ({ t, i18n: { changeLanguage: () => {} } }),
}));

const price = (text: string) => (_: string, element: Element | null) =>
  element?.tagName === 'SPAN' && element.textContent?.replace(/\s/g, ' ') === text;

function openApp(path: string) {
  render(
    <MemoryRouter initialEntries={[path]}>
      <Header />
      <Routes>
        <Route path="/home" element={<Home />} />
        <Route path="/car/:id" element={<p>car page</p>} />
      </Routes>
    </MemoryRouter>,
  );
}

function marketButton() {
  return screen.getByRole('button', { name: /landing.selectMarket/ });
}

function chooseGermany() {
  fireEvent.keyDown(marketButton(), { key: 'ArrowDown' });
  fireEvent.click(screen.getByRole('option', { name: /landing.germany/ }));
}

describe('Header market dropdown', () => {
  beforeEach(() => {
    cleanup();
    localStorage.clear();
  });

  it('switches the open preference form to the chosen market', () => {
    localStorage.setItem('ca_market', 'tn');
    openApp('/home');
    fireEvent.click(screen.getByRole('button', { name: 'bodyTypes.suv' }));

    chooseGermany();

    expect(marketButton().textContent).toContain('landing.germany');
    expect(localStorage.getItem('ca_market')).toBe('de');
    expect(screen.getByText(price('home.priceOrLess 5.000 €'))).toBeTruthy();
    expect(screen.getByText(price('80.000+ €'))).toBeTruthy();
    expect(screen.getByRole('button', { name: 'bodyTypes.suv' }).className).toContain('bg-peach');
  });

  it('leaves a car of the previous market', () => {
    localStorage.setItem('ca_market', 'tn');
    openApp('/car/1');

    chooseGermany();

    expect(screen.queryByText('car page')).toBeNull();
    expect(screen.getByText(price('80.000+ €'))).toBeTruthy();
  });

  it('links to the favourites, from wider screens only', () => {
    openApp('/car/1');

    const link = screen.getByRole('link', { name: 'nav.favorites' });

    expect(link.getAttribute('href')).toBe('/favorites');
    expect(link.className).toContain('hidden md:inline-flex');
  });

  it('is hidden until a market has been chosen', () => {
    openApp('/car/1');

    expect(screen.queryByRole('button', { name: /landing.selectMarket/ })).toBeNull();
  });
});
