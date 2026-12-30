import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { getVehiclesByIds } from '../services/vehicles.api';
import { useFavorites } from '../store/useFavorites';
import { useCompare } from '../hooks/useCompare';
import { useScrollRestoration } from '../hooks/useScrollRestoration';
import { errorKey } from '../lib/errorKey';
import VehicleGrid from '../components/vehicles/VehicleGrid';
import CompareBar from '../components/vehicles/CompareBar';
import LoadingSpinner from '../components/ui/LoadingSpinner';
import Button from '../components/ui/Button';
import type { Vehicle } from '@shared/types';

// The most the API returns in one request
const MAX_SHOWN = 500;

export default function Favorites() {
  const { t } = useTranslation();
  const { favorites } = useFavorites();
  // Loaded once: afterwards the list only shrinks as hearts are removed
  const [savedIds] = useState(() => favorites.slice(-MAX_SHOWN));
  const [loaded, setLoaded] = useState<Vehicle[]>([]);
  const [loading, setLoading] = useState(savedIds.length > 0);
  const [error, setError] = useState<string | null>(null);
  const { selectedIds, toggleCompare } = useCompare();

  useEffect(() => {
    if (savedIds.length === 0) return;
    let cancelled = false;
    getVehiclesByIds(savedIds)
      .then((data) => {
        if (!cancelled) setLoaded(data);
      })
      .catch((err) => {
        if (!cancelled) setError(errorKey(err));
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [savedIds]);

  useScrollRestoration(!loading);

  // Cars no longer listed are not returned, so they simply don't show
  const vehicles = loaded.filter((v) => favorites.includes(v.id));
  const compareIds = selectedIds.filter((id) => favorites.includes(id));

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <LoadingSpinner size="lg" />
      </div>
    );
  }

  return (
    <div className="pb-8 space-y-6">
      <h1 className="font-display text-3xl text-charcoal">{t('nav.favorites')}</h1>

      {error ? (
        <p className="py-20 text-center text-warmgray font-body">{t(error)}</p>
      ) : vehicles.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-20 space-y-3 text-center">
          <svg
            className="w-16 h-16 text-warmgray/40"
            fill="none"
            viewBox="0 0 24 24"
            stroke="currentColor"
            strokeWidth="1.5"
            aria-hidden="true"
          >
            <path d="M20.84 4.61a5.5 5.5 0 00-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 00-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 000-7.78z" />
          </svg>
          <p className="text-lg font-display text-charcoal">{t('favorites.empty')}</p>
          <p className="text-warmgray font-body text-sm">{t('favorites.emptyDesc')}</p>
          <Link to="/home">
            <Button variant="secondary" size="sm">
              {t('home.findCars')}
            </Button>
          </Link>
        </div>
      ) : (
        <VehicleGrid
          vehicles={vehicles}
          compareIds={compareIds}
          onCompareToggle={toggleCompare}
        />
      )}

      <CompareBar ids={compareIds} />
    </div>
  );
}
