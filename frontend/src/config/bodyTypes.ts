import type { BodyType } from '@shared/types';

const everywhere: BodyType[] = ['sedan', 'suv', 'hatchback', 'minivan', 'coupe', 'wagon'];

/** Germany's source files pickups under SUV, so only Tunisia offers them */
const byMarket: Record<string, BodyType[]> = {
  tn: [...everywhere, 'pickup'],
  de: everywhere,
};

export function offeredBodyTypes(market: string): BodyType[] {
  return byMarket[market] ?? everywhere;
}

/** The saved choices that apply here: one not on the form must not filter anything */
export function appliedBodyTypes(market: string, chosen: BodyType[]): BodyType[] {
  return chosen.filter((type) => offeredBodyTypes(market).includes(type));
}
