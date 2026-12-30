import { beforeEach, describe, it, expect, vi } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import FilterChips from './FilterChips';

const { t } = vi.hoisted(() => ({
  t: (key: string, values?: { price?: string }) => (values?.price ? `${key} ${values.price}` : key),
}));
vi.mock('react-i18next', () => ({ useTranslation: () => ({ t }) }));

const save = (prefs: object) => localStorage.setItem('ca_preferences', JSON.stringify(prefs));
const saved = () => JSON.parse(localStorage.getItem('ca_preferences')!);
const chips = () => screen.queryAllByRole('button').map((b) => b.textContent!.replace(/\s/g, ' '));

describe('FilterChips', () => {
  const onRemove = vi.fn();
  beforeEach(() => {
    cleanup();
    localStorage.clear();
    onRemove.mockReset();
  });
  const open = (market: string) => render(<FilterChips market={market} onRemove={onRemove} />);

  it('takes no room when nothing filters', () => {
    save({ budgets: { tn: [10000, 200000] }, condition: 'both' });

    expect(open('tn').container.firstChild).toBeNull();
  });

  it('shows each choice of the form, leaving out open budget sides', () => {
    save({
      budgets: { tn: [20000, 200000] },
      condition: 'used',
      bodyTypes: ['suv', 'pickup'],
      fuelType: 'diesel',
      transmission: 'manual',
    });

    open('tn');

    expect(chips()).toEqual([
      'filters.minPrice 20 000 DT',
      'home.conditionUsed',
      'bodyTypes.suv',
      'bodyTypes.pickup',
      'fuelTypes.diesel',
      'home.transmissionManual',
    ]);
  });

  it('leaves out a body type the market does not offer', () => {
    save({ bodyTypes: ['pickup'] });

    expect(open('de').container.firstChild).toBeNull();
  });

  it('removes the choice from the saved preferences', () => {
    save({ budgets: { de: [10000, 40000] }, condition: 'new', bodyTypes: ['suv', 'wagon'] });
    open('de');

    const remove = (text: string) =>
      fireEvent.click(screen.getAllByRole('button').find((b) => b.textContent!.includes(text))!);
    remove('filters.maxPrice');
    remove('home.conditionNew');
    remove('bodyTypes.suv');

    expect(saved().budgets.de).toEqual([10000, 80000]);
    expect(saved().condition).toBe('both');
    expect(saved().bodyTypes).toEqual(['wagon']);
    expect(onRemove).toHaveBeenCalledTimes(3);
    expect(chips()).toEqual(['filters.minPrice 10.000 €', 'bodyTypes.wagon']);
  });
});
