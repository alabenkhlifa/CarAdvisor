import { beforeEach, describe, it, expect, vi } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import Home from './Home';

vi.mock('react-i18next', () => ({
  useTranslation: () => ({ t: (key: string) => key }),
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

    expect(screen.getByText('5,000 €')).toBeTruthy();
    expect(screen.getByText('80,000 €')).toBeTruthy();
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

    expect(screen.getByText('80,000 €')).toBeTruthy();
  });

  it('keeps a saved budget within the slider range', () => {
    localStorage.setItem('ca_preferences', JSON.stringify({ budgets: { de: [1000, 200000] } }));

    openHome('de');

    expect(screen.getByText('5,000 €')).toBeTruthy();
    expect(screen.getByText('80,000 €')).toBeTruthy();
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
