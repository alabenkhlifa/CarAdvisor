import type { Vehicle } from '../entities/vehicle.entity';

/**
 * A car's body type in SQL: its own, or its model's when it has none. Expects
 * the aliases `v` and `model`. The two columns have separate enum types, hence
 * the casts.
 */
export const BODY_TYPE_SQL = 'COALESCE(v."bodyType"::text, model."bodyType"::text)';

/** The same rule for a loaded car */
export function bodyTypeOf(vehicle: Pick<Vehicle, 'bodyType' | 'model'>) {
  return vehicle.bodyType ?? vehicle.model?.bodyType;
}
