import { majorityBodyTypes, modelKey } from './body-type-majority';
import { BodyType } from '../../entities/model.entity';

const rows = (brand: string, model: string, bodyType: BodyType | null, times = 1) =>
  Array.from({ length: times }, () => ({ brand, model, bodyType }));

describe('majorityBodyTypes', () => {
  const typeOf = (all: ReturnType<typeof rows>) =>
    majorityBodyTypes(all).get(modelKey('Volkswagen', 'T-Roc'));

  it('takes the commonest type, whatever the capitals', () => {
    expect(
      typeOf([
        ...rows('Volkswagen', 'T-ROC', BodyType.SEDAN, 2),
        ...rows('VOLKSWAGEN', 't-roc', BodyType.SUV),
        ...rows('Volkswagen', 'T-Roc', BodyType.SUV, 2),
      ]),
    ).toBe('suv');
  });

  it('prefers the type that is not sedan on a tie', () => {
    const sedan = rows('Volkswagen', 'T-Roc', BodyType.SEDAN);
    const suv = rows('Volkswagen', 'T-Roc', BodyType.SUV);

    expect(typeOf([...sedan, ...suv])).toBe('suv');
    expect(typeOf([...suv, ...sedan])).toBe('suv');
  });

  it('does not count rows of unknown type', () => {
    expect(
      typeOf([...rows('Volkswagen', 'T-Roc', null, 5), ...rows('Volkswagen', 'T-Roc', BodyType.SUV)]),
    ).toBe('suv');
    expect(typeOf(rows('Volkswagen', 'T-Roc', null, 5))).toBeUndefined();
  });

  it('names a model without one after its brand', () => {
    expect(majorityBodyTypes(rows('Mini', '', BodyType.COUPE)).get(modelKey('Mini', 'Mini'))).toBe('coupe');
  });
});
