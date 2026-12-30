import { useState, useEffect, useCallback } from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router-dom';
import { useMarket } from '../store/useMarket';
import { usePreferences } from '../store/usePreferences';
import type { BodyType } from '@shared/types';
import RangeSlider from '../components/ui/RangeSlider';
import Button from '../components/ui/Button';
import { offeredBodyTypes } from '../config/bodyTypes';
import { budgetRanges } from '../config/budget';
import { formatPrice } from '../lib/format';

const fuelTypes = ['petrol', 'diesel', 'hybrid', 'electric'] as const;
const conditions = ['new', 'used', 'both'] as const;
const transmissions = ['manual', 'automatic', 'any'] as const;

const marketFlags: Record<string, string> = {
  tn: '\u{1F1F9}\u{1F1F3}',
  de: '\u{1F1E9}\u{1F1EA}',
};

export default function Home() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { market } = useMarket();
  const { preferences, setPreferences } = usePreferences();

  // Redirect to landing if no market
  useEffect(() => {
    if (!market) {
      navigate('/', { replace: true });
    }
  }, [market, navigate]);

  const config = budgetRanges[market || 'tn'];

  // Local form state
  const [budgets, setBudgets] = useState(preferences.budgets);
  const [condition, setCondition] = useState<'new' | 'used' | 'both'>(
    preferences.condition ?? 'both',
  );
  const [selectedBodyTypes, setSelectedBodyTypes] = useState<BodyType[]>(
    preferences.bodyTypes,
  );
  const [fuelType, setFuelType] = useState<string | null>(preferences.fuelType);
  const [transmission, setTransmission] = useState<'manual' | 'automatic' | null>(
    preferences.transmission,
  );

  const toggleBodyType = useCallback((bt: BodyType) => {
    setSelectedBodyTypes((prev) =>
      prev.includes(bt) ? prev.filter((b) => b !== bt) : [...prev, bt],
    );
  }, []);

  if (!market) return null;

  const [savedMin, savedMax] = budgets[market] ?? [config.min, config.max];
  const budget: [number, number] = [
    Math.max(savedMin, config.min),
    Math.min(savedMax, config.max),
  ];

  // The ends of the slider are open: there is no limit beyond them
  const formatBudget = (value: number) => {
    if (value >= config.max) return formatPrice(value, market, { orMore: true });
    const price = formatPrice(value, market);
    return value <= config.min ? t('home.priceOrLess', { price }) : price;
  };

  const handleSubmit = () => {
    setPreferences({
      budgets: { ...budgets, [market]: budget },
      condition,
      bodyTypes: selectedBodyTypes,
      fuelType,
      transmission,
    });
    navigate('/recommendations');
  };

  return (
    <div className="pb-8">
      {/* Title */}
      <div className="mb-8">
        <div className="flex items-center gap-2 mb-1">
          <h1 className="font-display text-3xl sm:text-4xl text-charcoal">
            {t('home.title')}
          </h1>
          <span className="text-xl" title={market}>
            {marketFlags[market]}
          </span>
        </div>
      </div>

      <div className="space-y-8">
        {/* Budget */}
        <section>
          <h2 className="font-body font-semibold text-base text-charcoal mb-4">
            {t('home.budget')}
          </h2>
          <RangeSlider
            min={config.min}
            max={config.max}
            step={config.step}
            value={budget}
            onChange={(value) => setBudgets((prev) => ({ ...prev, [market]: value }))}
            formatLabel={formatBudget}
            minLabel={t('home.budgetMin')}
            maxLabel={t('home.budgetMax')}
          />
        </section>

        {/* Condition */}
        <section>
          <h2 className="font-body font-semibold text-base text-charcoal mb-3">
            {t('home.condition')}
          </h2>
          <div className="flex flex-wrap gap-2">
            {conditions.map((c) => (
              <button
                key={c}
                onClick={() => setCondition(c)}
                aria-pressed={condition === c}
                className={`
                  px-5 py-2 rounded-full text-sm font-medium font-body
                  transition-all duration-150 border
                  ${
                    condition === c
                      ? 'bg-terracotta text-white border-terracotta'
                      : 'bg-surface text-charcoal border-warmgray-border hover:border-warmgray'
                  }
                `}
              >
                {t(`home.condition${c.charAt(0).toUpperCase() + c.slice(1)}`)}
              </button>
            ))}
          </div>
        </section>

        {/* Body Type */}
        <section>
          <h2 className="font-body font-semibold text-base text-charcoal mb-3">
            {t('home.bodyType')}
          </h2>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
            {offeredBodyTypes(market).map((bt) => {
              const isSelected = selectedBodyTypes.includes(bt);
              return (
                <button
                  key={bt}
                  onClick={() => toggleBodyType(bt)}
                  aria-pressed={isSelected}
                  className={`
                    rounded-xl border-2 px-4 py-3
                    text-sm font-medium font-body text-center
                    transition-all duration-150
                    ${
                      isSelected
                        ? 'border-terracotta bg-peach text-terracotta'
                        : 'border-warmgray-border bg-surface text-charcoal hover:border-warmgray'
                    }
                  `}
                >
                  {t(`bodyTypes.${bt}`)}
                </button>
              );
            })}
          </div>
        </section>

        {/* Fuel Type */}
        <section>
          <h2 className="font-body font-semibold text-base text-charcoal mb-3">
            {t('home.fuelType')}
          </h2>
          <div className="flex flex-wrap gap-2">
            {fuelTypes.map((ft) => (
              <button
                key={ft}
                onClick={() => setFuelType(fuelType === ft ? null : ft)}
                aria-pressed={fuelType === ft}
                className={`
                  px-5 py-2 rounded-full text-sm font-medium font-body
                  transition-all duration-150 border
                  ${
                    fuelType === ft
                      ? 'bg-terracotta text-white border-terracotta'
                      : 'bg-surface text-charcoal border-warmgray-border hover:border-warmgray'
                  }
                `}
              >
                {t(`fuelTypes.${ft}`)}
              </button>
            ))}
          </div>
        </section>

        {/* Transmission */}
        <section>
          <h2 className="font-body font-semibold text-base text-charcoal mb-3">
            {t('home.transmission')}
          </h2>
          <div className="flex flex-wrap gap-2">
            {transmissions.map((tr) => {
              const isActive =
                tr === 'any'
                  ? transmission === null
                  : transmission === tr;
              return (
                <button
                  key={tr}
                  onClick={() => setTransmission(tr === 'any' ? null : tr)}
                  aria-pressed={isActive}
                  className={`
                    px-5 py-2 rounded-full text-sm font-medium font-body
                    transition-all duration-150 border
                    ${
                      isActive
                        ? 'bg-terracotta text-white border-terracotta'
                        : 'bg-surface text-charcoal border-warmgray-border hover:border-warmgray'
                    }
                  `}
                >
                  {t(`home.transmission${tr.charAt(0).toUpperCase() + tr.slice(1)}`)}
                </button>
              );
            })}
          </div>
        </section>

        {/* Submit */}
        <div className="pt-4">
          <Button
            variant="primary"
            size="lg"
            fullWidth
            onClick={handleSubmit}
          >
            {t('home.findCars')}
          </Button>
        </div>
      </div>
    </div>
  );
}
