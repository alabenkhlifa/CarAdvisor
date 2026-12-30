import { BodyType } from '../../entities/model.entity';
import { NormalizedCarRow } from './csv-parser.service';

type TypedRow = Pick<NormalizedCarRow, 'brand' | 'model' | 'bodyType'>;

/** The same model whatever the capitals; a row without a model is named after its brand */
export function modelKey(brand: string, model: string): string {
  return `${brand}|${model || brand}`.toLowerCase();
}

/**
 * The commonest known body type of each model. A tie goes to a type other than
 * sedan. Models with no known type are left out.
 */
export function majorityBodyTypes(rows: TypedRow[]): Map<string, BodyType> {
  const votes = new Map<string, Map<BodyType, number>>();
  for (const row of rows) {
    if (!row.bodyType) continue;
    const key = modelKey(row.brand, row.model);
    const counts = votes.get(key) ?? new Map<BodyType, number>();
    counts.set(row.bodyType, (counts.get(row.bodyType) ?? 0) + 1);
    votes.set(key, counts);
  }

  // Last resort on a tie is the order of the enum, so row order never matters
  const order = Object.values(BodyType);
  const rank = (type: BodyType) => (type === BodyType.SEDAN ? order.length : order.indexOf(type));

  return new Map(
    [...votes].map(([key, counts]) => [
      key,
      [...counts].sort(([a, n], [b, m]) => m - n || rank(a) - rank(b))[0][0],
    ]),
  );
}
