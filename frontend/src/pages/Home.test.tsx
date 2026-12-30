import { beforeEach, describe, it, expect, vi } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import Home from './Home';

// Keeps the values put into a text, so that prices can be asserted
const { t } = vi.hoisted(() => ({
  t: (key: string, values?: object) => (values ? `${key} ${Object.values(values).join(' ')}` : key),
}));

vi.mock('react-i18next', () => ({
  useTranslation: () => ({ t }),
}));

function openHome(market: string) {
  cleanup();
  localStorage.setItem('ca_market', market);
  render(
    <MemoryRouter>
      <Home />
    </MemoryRouter>,
  );
}

function sliderValues() {
  return screen.getAllByRole('slider').map((s) => Number((s as HTMLInputElement).value));
}

function submit() {
  fireEvent.click(screen.getByRole('button', { name: 'home.findCars' }));
}

describe('Home budget', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it('does not reuse the budget of another market', () => {
    openHome('tn');
    submit();

    openHome('de');

    expect(screen.getByText('home.priceOrLess 5,000 €')).toBeTruthy();
    expect(screen.getByText('home.priceOrMore 80,000 €')).toBeTruthy();
  });

  it('remembers the budget of each market', () => {
    openHome('tn');
    fireEvent.change(screen.getAllByRole('slider')[1], { target: { value: '100000' } });
    submit();
    openHome('de');
    fireEvent.change(screen.getAllByRole('slider')[1], { target: { value: '20000' } });
    submit();

    openHome('tn');
    expect(sliderValues()).toEqual([10000, 100000]);
    openHome('de');
    expect(sliderValues()).toEqual([5000, 20000]);
  });

  it('ignores budgets saved without a market', () => {
    localStorage.setItem('ca_preferences', JSON.stringify({ budgetMin: 10000, budgetMax: 200000 }));

    openHome('de');

    expect(screen.getByText('home.priceOrMore 80,000 €')).toBeTruthy();
  });

  it('keeps a saved budget within the slider range', () => {
    localStorage.setItem('ca_preferences', JSON.stringify({ budgets: { de: [1000, 200000] } }));

    openHome('de');

    expect(screen.getByText('home.priceOrLess 5,000 €')).toBeTruthy();
    expect(screen.getByText('home.priceOrMore 80,000 €')).toBeTruthy();
  });
});

describe('Home body types', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  const chip = (type: string) => screen.getByRole('button', { name: `bodyTypes.${type}` });
  const saved = () => JSON.parse(localStorage.getItem('ca_preferences')!);

  it('keeps every chosen body type', () => {
    openHome('tn');
    fireEvent.click(chip('suv'));
    fireEvent.click(chip('sedan'));
    submit();

    expect(saved().bodyTypes).toEqual(['suv', 'sedan']);
    openHome('tn');
    expect(chip('suv').className).toContain('bg-peach');
    expect(chip('sedan').className).toContain('bg-peach');
    expect(chip('coupe').className).not.toContain('bg-peach');
  });

  it('honours a single body type saved earlier, until it is unchosen', () => {
    localStorage.setItem('ca_preferences', JSON.stringify({ bodyType: 'suv' }));

    openHome('tn');
    expect(chip('suv').className).toContain('bg-peach');
    fireEvent.click(chip('suv'));
    submit();

    openHome('tn');
    expect(chip('suv').className).not.toContain('bg-peach');
  });
});

describe('Home pickup', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  const pickup = () => screen.queryByRole('button', { name: 'bodyTypes.pickup' });

  it('is offered in Tunisia only, and remembered there', () => {
    openHome('tn');
    fireEvent.click(pickup()!);
    submit();

    openHome('de');
    expect(pickup()).toBeNull();
    submit();

    openHome('tn');
    expect(pickup()!.className).toContain('bg-peach');
  });
});

describe('Home budget ends', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  const slider = (name: string) => screen.getByRole('slider', { name });

  it('says that the ends have no limit, in words a screen reader repeats', () => {
    openHome('tn');

    expect(screen.getByText('home.priceOrMore 200,000 TND')).toBeTruthy();
    expect(slider('home.budgetMin').getAttribute('aria-valuetext')).toBe('home.priceOrLess 10,000 TND');
    expect(slider('home.budgetMax').getAttribute('aria-valuetext')).toBe('home.priceOrMore 200,000 TND');

    fireEvent.change(slider('home.budgetMax'), { target: { value: '100000' } });
    expect(slider('home.budgetMax').getAttribute('aria-valuetext')).toBe('100,000 TND');
    expect(screen.getByText('100,000 TND')).toBeTruthy();
  });
});
