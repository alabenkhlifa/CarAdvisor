import { useTranslation } from 'react-i18next';
import { usePreferences } from '../../store/usePreferences';
import { appliedBodyTypes } from '../../config/bodyTypes';
import { budgetRanges, budgetLimits } from '../../config/budget';
import { formatPrice } from '../../lib/format';
import { bodyTypeLabel, fuelLabel, transmissionLabel } from '../../lib/labels';

interface FilterChipsProps {
  market: string;
  onRemove: () => void;
}

/** The choices made on the preference form that narrow the results */
export default function FilterChips({ market, onRemove }: FilterChipsProps) {
  const { t } = useTranslation();
  const { preferences, setPreferences } = usePreferences();
  const { budgets, condition, bodyTypes, fuelType, transmission } = preferences;
  const { minPrice, maxPrice } = budgetLimits(market, budgets[market]);

  const openSide = (side: 0 | 1) => {
    const budget: [number, number] = [...budgets[market]];
    budget[side] = side === 0 ? budgetRanges[market].min : budgetRanges[market].max;
    setPreferences({ budgets: { ...budgets, [market]: budget } });
  };

  const chips: { key: string; label: string; remove: () => void }[] = [];
  if (minPrice !== undefined) {
    chips.push({
      key: 'minPrice',
      label: t('filters.minPrice', { price: formatPrice(minPrice, market) }),
      remove: () => openSide(0),
    });
  }
  if (maxPrice !== undefined) {
    chips.push({
      key: 'maxPrice',
      label: t('filters.maxPrice', { price: formatPrice(maxPrice, market) }),
      remove: () => openSide(1),
    });
  }
  if (condition === 'new' || condition === 'used') {
    chips.push({
      key: 'condition',
      label: t(condition === 'new' ? 'home.conditionNew' : 'home.conditionUsed'),
      remove: () => setPreferences({ condition: 'both' }),
    });
  }
  appliedBodyTypes(market, bodyTypes).forEach((type) => {
    chips.push({
      key: type,
      label: bodyTypeLabel(t, type),
      remove: () => setPreferences({ bodyTypes: bodyTypes.filter((b) => b !== type) }),
    });
  });
  if (fuelType) {
    chips.push({
      key: 'fuel',
      label: fuelLabel(t, fuelType),
      remove: () => setPreferences({ fuelType: null }),
    });
  }
  if (transmission) {
    chips.push({
      key: 'transmission',
      label: transmissionLabel(t, transmission),
      remove: () => setPreferences({ transmission: null }),
    });
  }

  if (chips.length === 0) return null;

  return (
    <div className="flex flex-wrap gap-2 mt-3">
      {chips.map((chip) => (
        <button
          key={chip.key}
          type="button"
          onClick={() => {
            chip.remove();
            onRemove();
          }}
          aria-label={t('filters.remove', { filter: chip.label })}
          className="inline-flex items-center gap-1.5 rounded-full border border-terracotta bg-peach px-3 py-1.5 text-sm font-medium font-body text-terracotta hover:bg-terracotta hover:text-white transition-colors"
        >
          {chip.label}
          <svg className="w-3 h-3" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" aria-hidden="true">
            <path d="M6 6l12 12M18 6L6 18" />
          </svg>
        </button>
      ))}
    </div>
  );
}
