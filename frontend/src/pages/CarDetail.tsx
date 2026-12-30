import { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { useVehicle } from '../hooks/useVehicle';
import PriceDisplay from '../components/vehicles/PriceDisplay';
import PhotoSlider from '../components/vehicles/PhotoSlider';
import SpecsGrid from '../components/vehicles/SpecsGrid';
import BackLink from '../components/vehicles/BackLink';
import Badge from '../components/ui/Badge';
import Button from '../components/ui/Button';
import LoadingSpinner from '../components/ui/LoadingSpinner';
import ToggleButton from '../components/ui/ToggleButton';
import CompareBar from '../components/vehicles/CompareBar';
import { useFavorites } from '../store/useFavorites';
import { useCompare } from '../store/useCompare';
import { carName } from '../lib/carName';
import { groupFeatures } from '../lib/featureCategory';

const gradients = [
  'from-terracotta/20 to-peach/30',
  'from-sage/20 to-cream/40',
  'from-peach/30 to-terracotta/10',
  'from-warmgray/10 to-sage/20',
];

export default function CarDetail() {
  const { id } = useParams<{ id: string }>();
  const { t } = useTranslation();
  const { vehicle, loading, error } = useVehicle(Number(id));
  const [failedPhotos, setFailedPhotos] = useState<string[]>([]);
  const { isFavorite, toggleFavorite } = useFavorites();
  const { selectedIds, toggleCompare } = useCompare();
  const name = vehicle ? carName(vehicle) : '';

  useEffect(() => {
    if (!name) return;
    const previous = document.title;
    document.title = `${name} · CarAdvisor`;
    return () => {
      document.title = previous;
    };
  }, [name]);

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <LoadingSpinner size="lg" />
      </div>
    );
  }

  if (error || !vehicle) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[60vh] space-y-4">
        <p className="text-warmgray font-body">
          {t(error ?? 'carDetail.notFound')}
        </p>
        <BackLink className="text-terracotta hover:text-terracotta-hover font-body font-medium transition-colors" />
      </div>
    );
  }

  const marketCode = vehicle.market?.code ?? 'tn';
  const gradient = gradients[vehicle.id % gradients.length];
  const photos = [vehicle.imageUrl, ...vehicle.moreImageUrls].filter(
    (photo): photo is string => !!photo && !failedPhotos.includes(photo),
  );

  const featureKeys = vehicle.features
    ? Object.keys(vehicle.features).filter((k) => vehicle.features![k])
    : [];

  return (
    <div className="max-w-4xl mx-auto px-4 py-8 space-y-8">
      {/* Back button */}
      <BackLink
        className="inline-flex items-center gap-1.5 text-sm text-warmgray hover:text-charcoal font-body transition-colors"
        icon={
          <svg
            className="w-4 h-4"
            fill="none"
            viewBox="0 0 24 24"
            stroke="currentColor"
            strokeWidth="2"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              d="M15 19l-7-7 7-7"
            />
          </svg>
        }
      />

      {!vehicle.isAvailable && (
        <p role="status" className="rounded-2xl bg-peach px-5 py-4 text-sm font-medium text-charcoal font-body">
          {t('carDetail.unlisted')}
        </p>
      )}

      {/* Photos */}
      <div
        className={`relative w-full aspect-[16/10] rounded-2xl overflow-hidden ${photos.length > 0 ? 'bg-surface' : `bg-gradient-to-br ${gradient}`}`}
      >
        {photos.length > 0 ? (
          <PhotoSlider
            key={vehicle.id}
            photos={photos}
            name={name}
            onPhotoError={(photo) => setFailedPhotos((failed) => [...failed, photo])}
          />
        ) : (
          <div data-testid="car-placeholder" className="absolute inset-0 flex items-center justify-center">
            <svg
              className="w-24 h-24 text-charcoal/10"
              fill="currentColor"
              viewBox="0 0 24 24"
            >
              <path d="M18.92 6.01C18.72 5.42 18.16 5 17.5 5h-11c-.66 0-1.21.42-1.42 1.01L3 12v8c0 .55.45 1 1 1h1c.55 0 1-.45 1-1v-1h12v1c0 .55.45 1 1 1h1c.55 0 1-.45 1-1v-8l-2.08-5.99zM6.5 16c-.83 0-1.5-.67-1.5-1.5S5.67 13 6.5 13s1.5.67 1.5 1.5S7.33 16 6.5 16zm11 0c-.83 0-1.5-.67-1.5-1.5s.67-1.5 1.5-1.5 1.5.67 1.5 1.5-.67 1.5-1.5 1.5zM5 11l1.5-4.5h11L19 11H5z" />
            </svg>
          </div>
        )}

        {/* Condition badge */}
        <div className="absolute top-4 left-4">
          <Badge variant={vehicle.condition === 'new' ? 'success' : 'default'}>
            {vehicle.condition === 'new'
              ? t('vehicle.new')
              : t('vehicle.used')}
          </Badge>
        </div>
      </div>

      {/* Title + Price */}
      <div className="space-y-2">
        <h1 className="font-display text-3xl sm:text-4xl text-charcoal">
          {name}
          {vehicle.trimName && (
            <span className="text-warmgray"> {vehicle.trimName}</span>
          )}
        </h1>
        <PriceDisplay price={vehicle.price} market={marketCode} />
        {/* Favorites and comparisons only show cars still listed */}
        {vehicle.isAvailable && (
          <div className="flex flex-wrap gap-3 pt-2">
            <ToggleButton
              pressed={isFavorite(vehicle.id)}
              onClick={() => toggleFavorite(vehicle.id)}
              icon={
                <svg className="w-4 h-4" viewBox="0 0 24 24" fill={isFavorite(vehicle.id) ? 'currentColor' : 'none'} stroke="currentColor" strokeWidth="2" aria-hidden="true">
                  <path d="M20.84 4.61a5.5 5.5 0 00-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 00-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 000-7.78z" />
                </svg>
              }
            >
              {t('vehicle.favorite')}
            </ToggleButton>
            <ToggleButton
              pressed={selectedIds.includes(vehicle.id)}
              onClick={() => toggleCompare(vehicle.id)}
              icon={
                <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <path d={selectedIds.includes(vehicle.id) ? 'M5 13l4 4L19 7' : 'M12 5v14M5 12h14'} />
                </svg>
              }
            >
              {t('vehicle.compare')}
            </ToggleButton>
          </div>
        )}
      </div>

      <CompareBar ids={selectedIds} />

      {/* Specs */}
      <div className="space-y-3">
        <h2 className="font-display text-xl text-charcoal">
          {t('carDetail.specs')}
        </h2>
        <div className="bg-surface rounded-2xl p-6 shadow-warm">
          <SpecsGrid vehicle={vehicle} />
        </div>
      </div>

      {/* Features */}
      {featureKeys.length > 0 && (
        <div className="space-y-5">
          <h2 className="font-display text-xl text-charcoal">
            {t('carDetail.features')}
          </h2>
          <div className="space-y-4">
            {groupFeatures(featureKeys).map(({ category, items }) => (
              <div key={category.key} className="space-y-2">
                <div className="flex items-center gap-2">
                  <span className={`w-2 h-2 rounded-full ${category.dot}`} />
                  <h3 className="text-sm font-body font-semibold text-charcoal/80 uppercase tracking-wide">
                    {t(`featureCategories.${category.key}`)}
                  </h3>
                  <span className="text-xs text-warmgray font-body">({items.length})</span>
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {items.map((feature) => (
                    <span
                      key={feature}
                      className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-medium font-body ${category.chip}`}
                    >
                      {category.icon}
                      {feature.replace(/_/g, ' ')}
                    </span>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* View original listing */}
      {vehicle.sourceUrl && (
        <div>
          <a
            href={vehicle.sourceUrl}
            target="_blank"
            rel="noopener noreferrer"
          >
            <Button variant="secondary">
              {t('carDetail.viewListing')}
              <svg
                className="w-4 h-4 ml-2"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
                strokeWidth="2"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14"
                />
              </svg>
            </Button>
          </a>
        </div>
      )}
    </div>
  );
}
