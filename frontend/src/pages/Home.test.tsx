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

// Intl separates digit groups with no-break spaces
const plain = (text: string | null) => (text ?? '').replace(/\s/g, ' ');
const price = (text: string) => (_: string, element: Element | null) =>
  element?.tagName === 'SPAN' && plain(element.textContent) === text;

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

    expect(screen.getByText(price('home.priceOrLess 5.000 €'))).toBeTruthy();
    expect(screen.getByText(price('80.000+ €'))).toBeTruthy();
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

    expect(screen.getByText(price('80.000+ €'))).toBeTruthy();
  });

  it('keeps a saved budget within the slider range', () => {
    localStorage.setItem('ca_preferences', JSON.stringify({ budgets: { de: [1000, 200000] } }));

    openHome('de');

    expect(screen.getByText(price('home.priceOrLess 5.000 €'))).toBeTruthy();
    expect(screen.getByText(price('80.000+ €'))).toBeTruthy();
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

    const spoken = (name: string) => plain(slider(name).getAttribute('aria-valuetext'));
    expect(screen.getByText(price('200 000+ DT'))).toBeTruthy();
    expect(spoken('home.budgetMin')).toBe('home.priceOrLess 10 000 DT');
    expect(spoken('home.budgetMax')).toBe('200 000+ DT');

    fireEvent.change(slider('home.budgetMax'), { target: { value: '100000' } });
    expect(spoken('home.budgetMax')).toBe('100 000 DT');
    expect(screen.getByText(price('100 000 DT'))).toBeTruthy();
  });
});

describe('Home filter buttons', () => {
  it('tell which are chosen', () => {
    localStorage.clear();
    openHome('tn');
    const pressed = (name: string) => screen.getByRole('button', { name }).getAttribute('aria-pressed');

    for (const name of ['home.conditionUsed', 'bodyTypes.suv', 'fuelTypes.diesel', 'home.transmissionManual']) {
      expect(pressed(name)).toBe('false');
      fireEvent.click(screen.getByRole('button', { name }));
      expect(pressed(name)).toBe('true');
    }
    expect(pressed('home.conditionBoth')).toBe('false');
    expect(pressed('home.transmissionAny')).toBe('false');
  });
});
