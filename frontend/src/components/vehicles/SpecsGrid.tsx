import { useTranslation } from 'react-i18next';
import type { Vehicle } from '@shared/types';
import { formatMileage } from '../../lib/format';
import { fuelLabel, transmissionLabel } from '../../lib/labels';

interface SpecsGridProps {
  vehicle: Vehicle;
}

export default function SpecsGrid({ vehicle }: SpecsGridProps) {
  const { t, i18n } = useTranslation();

  const specs = [
    { label: t('vehicle.year'), value: vehicle.year ?? '--' },
    {
      label: t('vehicle.mileage'),
      value: vehicle.mileageKm === null ? '--' : formatMileage(vehicle.mileageKm, i18n?.language),
    },
    { label: t('vehicle.fuel'), value: fuelLabel(t, vehicle.fuelType) },
    { label: t('vehicle.transmission'), value: transmissionLabel(t, vehicle.transmission) },
    { label: t('vehicle.engine'), value: vehicle.engineSize ?? '--' },
    {
      label: t('vehicle.horsepower'),
      value: vehicle.horsepower ? t('units.horsepower', { value: vehicle.horsepower }) : '--',
    },
    {
      label: t('vehicle.cvFiscal'),
      value: vehicle.cvFiscal ? t('units.fiscalPower', { value: vehicle.cvFiscal }) : '--',
    },
    { label: t('vehicle.color'), value: vehicle.color ?? '--', capitalize: true },
  ];

  return (
    <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
      {specs.map((spec) => (
        <div key={spec.label} className="space-y-1">
          <p className="text-sm font-medium text-warmgray font-body">
            {spec.label}
          </p>
          <p className={`text-base font-semibold text-charcoal font-body ${spec.capitalize ? 'capitalize' : ''}`}>
            {spec.value}
          </p>
        </div>
      ))}
    </div>
  );
}
