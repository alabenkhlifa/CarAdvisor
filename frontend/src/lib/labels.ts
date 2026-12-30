import type { TFunction } from 'i18next';

// A value without a translation is shown as the data has it

export function fuelLabel(t: TFunction, fuel: string | null): string {
  if (!fuel) return '--';
  return t(`fuelTypes.${fuel.toLowerCase()}`, { defaultValue: fuel });
}

export function transmissionLabel(t: TFunction, transmission: string | null): string {
  if (!transmission) return '--';
  const capitalized = transmission.charAt(0).toUpperCase() + transmission.slice(1).toLowerCase();
  return t(`home.transmission${capitalized}`, { defaultValue: transmission });
}

export function bodyTypeLabel(t: TFunction, bodyType: string): string {
  return t(`bodyTypes.${bodyType}`, { defaultValue: bodyType });
}
