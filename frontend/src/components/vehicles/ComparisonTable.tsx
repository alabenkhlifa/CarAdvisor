import { Fragment, type CSSProperties } from 'react';
import { useTranslation } from 'react-i18next';
import { formatMileage, formatPrice } from '../../lib/format';
import { carName } from '../../lib/carName';
import { bodyTypeLabel, fuelLabel, transmissionLabel } from '../../lib/labels';
import type { Vehicle } from '@shared/types';

interface ComparisonTableProps {
  vehicles: Vehicle[];
  onRemove?: (id: number) => void;
}

type CompareDirection = 'lower' | 'higher' | null;

type RowDef = {
  label: string;
  getValue: (v: Vehicle) => string;
  getNumeric?: (v: Vehicle) => number | null;
  // 'lower' = smaller value is better (price, mileage, cvFiscal)
  // 'higher' = bigger value is better (year, horsepower)
  // null = not comparable (body type, color, etc.)
  compare?: CompareDirection;
  /** For scraped text, which may come in lower case */
  capitalize?: boolean;
};

export default function ComparisonTable({
  vehicles,
  onRemove,
}: ComparisonTableProps) {
  const { t, i18n } = useTranslation();
  // Prices in different currencies can't be ranked
  const oneCurrency = new Set(vehicles.map((v) => v.market?.code)).size === 1;

  const rows: RowDef[] = [
    {
      label: t('vehicle.bodyType'),
      getValue: (v) => {
        const type = v.bodyType ?? v.model?.bodyType;
        return type ? bodyTypeLabel(t, type) : '--';
      },
    },
    {
      label: t('vehicle.price'),
      getValue: (v) => formatPrice(v.price, v.market?.code ?? 'tn'),
      getNumeric: (v) => Number(v.price),
      compare: oneCurrency ? 'lower' : null,
    },
    {
      label: t('vehicle.year'),
      getValue: (v) => (v.year ? String(v.year) : '--'),
      getNumeric: (v) => v.year,
      compare: 'higher',
    },
    {
      label: t('vehicle.condition'),
      getValue: (v) =>
        v.condition === 'new' ? t('vehicle.new') : t('vehicle.used'),
    },
    {
      label: t('vehicle.mileage'),
      getValue: (v) =>
        v.mileageKm === null ? '--' : formatMileage(v.mileageKm, i18n?.language),
      getNumeric: (v) => v.mileageKm,
      compare: 'lower',
    },
    { label: t('vehicle.fuel'), getValue: (v) => fuelLabel(t, v.fuelType) },
    {
      label: t('vehicle.transmission'),
      getValue: (v) => transmissionLabel(t, v.transmission),
    },
    { label: t('vehicle.engine'), getValue: (v) => v.engineSize ?? '--' },
    {
      label: t('vehicle.horsepower'),
      getValue: (v) =>
        v.horsepower ? t('units.horsepower', { value: v.horsepower }) : '--',
      getNumeric: (v) => v.horsepower,
      compare: 'higher',
    },
    {
      label: t('vehicle.cvFiscal'),
      getValue: (v) =>
        v.cvFiscal ? t('units.fiscalPower', { value: v.cvFiscal }) : '--',
      getNumeric: (v) => v.cvFiscal,
      compare: 'lower',
    },
    { label: t('vehicle.color'), getValue: (v) => v.color ?? '--', capitalize: true },
  ];

  function getBestIds(row: RowDef): Set<number> {
    const best = new Set<number>();
    if (!row.compare || !row.getNumeric || vehicles.length < 2) return best;

    const entries = vehicles
      .map((v) => ({ id: v.id, value: row.getNumeric!(v) }))
      .filter((e): e is { id: number; value: number } => e.value !== null);

    if (entries.length < 2) return best;

    const bestValue =
      row.compare === 'lower'
        ? Math.min(...entries.map((e) => e.value))
        : Math.max(...entries.map((e) => e.value));

    // Only highlight if there's actually a difference between values
    const allSame = entries.every((e) => e.value === entries[0].value);
    if (allSame) return best;

    entries.forEach((e) => {
      if (e.value === bestValue) best.add(e.id);
    });

    return best;
  }

  // On phones two cars share the width; more scroll sideways, 150px each
  const scrolls = vehicles.length > 2;
  // Names stay in sight under the page header, where nothing scrolls sideways
  const stickyName = scrolls ? '' : 'max-md:sticky max-md:top-14 max-md:z-10 max-md:bg-surface';

  return (
    <div
      className={`rounded-2xl shadow-warm bg-surface ${scrolls ? 'overflow-x-auto' : 'md:overflow-x-auto'}`}
    >
      <table
        className="w-full text-left max-md:table-fixed max-md:min-w-[var(--phone-width)]"
        style={{ '--phone-width': scrolls ? `${vehicles.length * 150}px` : '100%' } as CSSProperties}
      >
        {/* Header: vehicle names + remove buttons */}
        <thead>
          <tr className="border-b border-warmgray-border">
            <th className="hidden md:table-cell p-4 font-body font-medium text-warmgray text-sm min-w-[140px]">
              {t('compare.vs')}
            </th>
            {vehicles.map((v) => (
              <th key={v.id} className={`p-3 md:p-4 align-top md:align-middle md:min-w-[180px] ${stickyName}`}>
                <div className="space-y-1">
                  <p className="font-display text-base text-charcoal break-words">{carName(v)}</p>
                  {v.trimName && (
                    <p className="text-xs text-warmgray font-body">
                      {v.trimName}
                    </p>
                  )}
                  {onRemove && (
                    <button
                      onClick={() => onRemove(v.id)}
                      className="text-xs text-terracotta hover:text-terracotta-hover font-body mt-1 transition-colors"
                    >
                      {t('compare.remove')}
                    </button>
                  )}
                </div>
              </th>
            ))}
          </tr>
        </thead>

        <tbody>
          {rows.map((row) => {
            const bestIds = getBestIds(row);
            return (
              <Fragment key={row.label}>
                {/* On phones the label sits above the values, not beside them */}
                <tr className="md:hidden">
                  <th
                    colSpan={vehicles.length}
                    scope="colgroup"
                    className="px-3 pt-3 text-xs font-medium text-warmgray font-body"
                  >
                    {/* Stays in sight while the cars scroll sideways */}
                    <span className="sticky left-3">{row.label}</span>
                  </th>
                </tr>
                <tr className="border-b border-warmgray-border/50 last:border-b-0">
                  <td className="hidden md:table-cell p-4 text-sm font-medium text-warmgray font-body">
                    {row.label}
                  </td>
                  {vehicles.map((v) => {
                    const isBest = bestIds.has(v.id);
                    return (
                      <td
                        key={v.id}
                        className={`px-3 pt-1 pb-3 md:p-4 text-sm font-body break-words ${
                          row.capitalize ? 'capitalize' : ''
                        } ${isBest ? 'text-sage font-semibold bg-sage/5' : 'text-charcoal'}`}
                      >
                        <span className="inline-flex items-center gap-1.5">
                          {row.getValue(v)}
                          {isBest && (
                            <svg
                              className="w-3.5 h-3.5 shrink-0 text-sage"
                              fill="currentColor"
                              viewBox="0 0 20 20"
                            >
                              <path
                                fillRule="evenodd"
                                d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z"
                                clipRule="evenodd"
                              />
                            </svg>
                          )}
                        </span>
                      </td>
                    );
                  })}
                </tr>
              </Fragment>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
