import { useState, useCallback, useEffect } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { useRecommendations } from '../hooks/useRecommendations';
import { useCompare } from '../store/useCompare';
import { useMarket } from '../store/useMarket';
import VehicleGrid from '../components/vehicles/VehicleGrid';
import CompareBar from '../components/vehicles/CompareBar';
import FilterChips from '../components/vehicles/FilterChips';
import { formatNumber } from '../lib/format';
import { hasNoModel } from '../lib/carName';
import { useScrollRestoration } from '../hooks/useScrollRestoration';
import LoadingSpinner from '../components/ui/LoadingSpinner';
import Button from '../components/ui/Button';
import Select from '../components/ui/Select';
import ChatPanel from '../components/chat/ChatPanel';
import { getBrands, getModels } from '../services/brands.api';
import { usePreferences, type Preferences } from '../store/usePreferences';
import { CHAT_ENABLED } from '../config/features';
import { appliedBodyTypes } from '../config/bodyTypes';
import { budgetLimits } from '../config/budget';
import type { Brand, Model } from '@shared/types';

const sortOptions = [
  { value: '', labelKey: 'recommendations.sortRelevance' },
  { value: 'price_asc', labelKey: 'recommendations.sortPriceAsc' },
  { value: 'price_desc', labelKey: 'recommendations.sortPriceDesc' },
  { value: 'year_desc', labelKey: 'recommendations.sortYearDesc' },
  { value: 'year_asc', labelKey: 'recommendations.sortYearAsc' },
];

function positiveInt(value: string | null): number | undefined {
  const n = Number(value);
  return Number.isInteger(n) && n > 0 ? n : undefined;
}

export default function Recommendations() {
  const { t, i18n } = useTranslation();
  // Kept in the address so that coming back from a car finds them again
  const [params, setParams] = useSearchParams();
  const sort = sortOptions.find((o) => o.value === params.get('sort'))?.value ?? '';
  const page = positiveInt(params.get('page')) ?? 1;
  const brandId = positiveInt(params.get('brand'));
  const modelId = brandId ? positiveInt(params.get('model')) : undefined;
  const [brands, setBrands] = useState<Brand[]>([]);
  const [models, setModels] = useState<Model[]>([]);
  const { market } = useMarket();
  const { preferences } = usePreferences();
  const prefsKey = JSON.stringify(preferences);
  const { vehicles, loading, error, total, totalPages } = useRecommendations(
    sort || undefined,
    page,
    brandId,
    modelId,
  );
  const { selectedIds, toggleCompare } = useCompare();
  const [aiSelectedIds, setAiSelectedIds] = useState<number[]>([]);

  useScrollRestoration(!loading);

  const updateParams = (changes: Record<string, string | number | undefined>) => {
    setParams(
      (prev) => {
        const next = new URLSearchParams(prev);
        Object.entries(changes).forEach(([key, value]) => {
          if (value) next.set(key, String(value));
          else next.delete(key);
        });
        return next;
      },
      { replace: true },
    );
  };

  const setPage = (next: number) => {
    updateParams({ page: next > 1 ? next : undefined });
    window.scrollTo({ top: 0, behavior: 'instant' });
  };

  const toggleAiSelect = useCallback((id: number) => {
    setAiSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((i) => i !== id) : [...prev, id],
    );
  }, []);

  const handleSortChange = (newSort: string) => {
    updateParams({ sort: newSort, page: undefined });
  };

  useEffect(() => {
    if (!market) return;
    let cancelled = false;
    const prefs: Preferences = JSON.parse(prefsKey);
    getBrands(market, {
      condition: prefs.condition === 'both' ? undefined : (prefs.condition ?? undefined),
      ...budgetLimits(market, prefs.budgets[market]),
      bodyType: appliedBodyTypes(market, prefs.bodyTypes),
      fuelType: prefs.fuelType ?? undefined,
      transmission: prefs.transmission ?? undefined,
    }).then((data) => {
      if (!cancelled) setBrands(data);
    }).catch(() => {});
    return () => { cancelled = true; };
  }, [market, prefsKey]);

  useEffect(() => {
    setModels([]);
    if (!brandId || !market) return;
    let cancelled = false;
    const prefs: Preferences = JSON.parse(prefsKey);
    getModels(brandId, {
      market,
      condition: prefs.condition === 'both' ? undefined : (prefs.condition ?? undefined),
      ...budgetLimits(market, prefs.budgets[market]),
      bodyType: appliedBodyTypes(market, prefs.bodyTypes),
      fuelType: prefs.fuelType ?? undefined,
      transmission: prefs.transmission ?? undefined,
    }).then((data) => {
      if (!cancelled) setModels(data);
    }).catch(() => {});
    return () => { cancelled = true; };
  }, [brandId, market, prefsKey]);

  const brandName = brands.find((b) => b.id === brandId)?.name ?? '';

  const handleBrandChange = (value: string) => {
    updateParams({ brand: value, model: undefined, page: undefined });
  };

  const handleModelChange = (value: string) => {
    updateParams({ model: value, page: undefined });
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <LoadingSpinner size="lg" />
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[60vh] space-y-4">
        <p className="text-warmgray font-body">{t(error)}</p>
        <Link
          to="/home"
          className="text-terracotta hover:text-terracotta-hover font-body font-medium transition-colors"
        >
          {t('recommendations.backToPreferences')}
        </Link>
      </div>
    );
  }

  return (
    <div className="pb-8 space-y-6">
      {/* Header */}
      <div>
        <Link
          to="/home"
          className="inline-flex items-center gap-1.5 text-sm text-warmgray hover:text-charcoal font-body transition-colors mb-2"
        >
          <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2">
            <path strokeLinecap="round" strokeLinejoin="round" d="M15 19l-7-7 7-7" />
          </svg>
          {t('recommendations.backToPreferences')}
        </Link>
        <div className="flex items-center justify-between flex-wrap gap-3">
          <h1 className="font-display text-3xl text-charcoal">
            {t('recommendations.title')}
            <span className="text-warmgray text-lg font-body font-normal ml-3 whitespace-nowrap">
              {t('recommendations.carCount', {
                count: total,
                formatted: formatNumber(total, i18n?.language),
              })}
            </span>
          </h1>
        </div>
        {market && <FilterChips market={market} onRemove={() => updateParams({ page: undefined })} />}
      </div>

      {/* Sort + filter controls */}
      <div className="flex items-center gap-3 overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
        <Select
          className="w-48"
          options={sortOptions.map((opt) => ({ value: opt.value, label: t(opt.labelKey) }))}
          value={sort}
          onChange={handleSortChange}
        />

        <Select
          className="w-44"
          options={[
            { value: '', label: t('recommendations.allBrands') },
            ...brands.map((b) => ({ value: String(b.id), label: b.name })),
          ]}
          value={String(brandId ?? '')}
          onChange={handleBrandChange}
        />

        <Select
          className="w-44"
          disabled={!brandId || models.length === 0}
          options={[
            { value: '', label: t('recommendations.allModels') },
            ...models.map((m) => ({
              value: String(m.id),
              label: hasNoModel(brandName, m.name) ? t('recommendations.modelUnspecified') : m.name,
            })),
          ]}
          value={String(modelId ?? '')}
          onChange={handleModelChange}
        />
      </div>

      {/* Results */}
      {vehicles.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-20 space-y-3">
          <svg
            className="w-16 h-16 text-warmgray/40"
            fill="none"
            viewBox="0 0 24 24"
            stroke="currentColor"
            strokeWidth="1.5"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              d="M21 21l-5.197-5.197m0 0A7.5 7.5 0 105.196 5.196a7.5 7.5 0 0010.607 10.607z"
            />
          </svg>
          <p className="text-lg font-display text-charcoal">
            {t('recommendations.noResults')}
          </p>
          <p className="text-warmgray font-body text-sm">
            {t('recommendations.noResultsDesc')}
          </p>
          <Link to="/home">
            <Button variant="secondary" size="sm">
              {t('recommendations.backToPreferences')}
            </Button>
          </Link>
        </div>
      ) : (
        <>
          <VehicleGrid
            vehicles={vehicles}
            compareIds={selectedIds}
            aiSelectedIds={aiSelectedIds}
            onCompareToggle={toggleCompare}
            onAiSelectToggle={toggleAiSelect}
          />

          {/* Pagination */}
          {totalPages > 1 && (
            <div className="flex flex-wrap items-center justify-center gap-2 pt-6">
              <button
                onClick={() => setPage(Math.max(1, page - 1))}
                disabled={page === 1}
                className="px-4 py-2 rounded-xl border border-warmgray-border text-sm font-body text-charcoal disabled:opacity-30 disabled:cursor-not-allowed hover:border-terracotta hover:text-terracotta transition-colors"
              >
                {t('recommendations.prev')}
              </button>

              {Array.from({ length: totalPages }, (_, i) => i + 1)
                .filter((p) => p === 1 || p === totalPages || Math.abs(p - page) <= 2)
                .map((p, idx, arr) => {
                  const showEllipsis = idx > 0 && p - arr[idx - 1] > 1;
                  return (
                    <span key={p} className="flex items-center gap-1">
                      {showEllipsis && (
                        <span className="text-warmgray px-1">...</span>
                      )}
                      <button
                        onClick={() => setPage(p)}
                        className={`w-10 h-10 rounded-xl text-sm font-body font-medium transition-colors ${
                          p === page
                            ? 'bg-terracotta text-white'
                            : 'border border-warmgray-border text-charcoal hover:border-terracotta hover:text-terracotta'
                        }`}
                      >
                        {p}
                      </button>
                    </span>
                  );
                })}

              <button
                onClick={() => setPage(Math.min(totalPages, page + 1))}
                disabled={page === totalPages}
                className="px-4 py-2 rounded-xl border border-warmgray-border text-sm font-body text-charcoal disabled:opacity-30 disabled:cursor-not-allowed hover:border-terracotta hover:text-terracotta transition-colors"
              >
                {t('recommendations.next')}
              </button>
            </div>
          )}
        </>
      )}

      <CompareBar ids={selectedIds} />

      {/* Chat — always floating overlay, never takes grid space */}
      {CHAT_ENABLED && (
        <ChatPanel
          currentResultIds={vehicles.map((v) => v.id)}
          aiSelectedCars={vehicles.filter((v) => aiSelectedIds.includes(v.id))}
        />
      )}
    </div>
  );
}
