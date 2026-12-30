import type { Vehicle } from '@shared/types';

/** Ads that name no model are stored with the brand as their model */
export function hasNoModel(brand: string, model: string): boolean {
  return !model || model.trim().toLowerCase() === brand.trim().toLowerCase();
}

export function carName(vehicle: Pick<Vehicle, 'model'>): string {
  const brand = vehicle.model?.brand?.name ?? '';
  const model = vehicle.model?.name ?? '';
  return hasNoModel(brand, model) ? brand || model : `${brand} ${model}`.trim();
}
