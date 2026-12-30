import { vehicleBodyType } from './vehicle-body-type';
import { BodyType } from '../../entities/model.entity';

const { SEDAN, SUV, HATCHBACK, MINIVAN, PICKUP, WAGON, COUPE, CONVERTIBLE } = BodyType;
const ad = (sourceId: string, bodyType: BodyType | null) => ({ sourceId, bodyType });

describe('vehicleBodyType', () => {
  it.each(['de-1', 'tn-used-1', 'tn-new-1'])("takes the ad's own type from %s", (sourceId) => {
    expect(vehicleBodyType(ad(sourceId, WAGON), SEDAN)).toBe(WAGON);
    expect(vehicleBodyType(ad(sourceId, COUPE), SUV)).toBe(COUPE);
    expect(vehicleBodyType(ad(sourceId, CONVERTIBLE), HATCHBACK)).toBe(CONVERTIBLE);
  });

  it("always takes the model's type for 9annas, where sellers type it in", () => {
    expect(vehicleBodyType(ad('tn-9annas-1', SEDAN), SUV)).toBe(SUV);
    expect(vehicleBodyType(ad('tn-9annas-1', SUV), WAGON)).toBe(WAGON);
  });

  it("takes the model's type when the ad's is unknown", () => {
    expect(vehicleBodyType(ad('de-1', null), WAGON)).toBe(WAGON);
  });

  it.each([HATCHBACK, SUV, MINIVAN, PICKUP])(
    'reads sedan as loose wording when the model is a %s',
    (modelType) => {
      expect(vehicleBodyType(ad('de-1', SEDAN), modelType)).toBe(modelType);
    },
  );

  it.each([SEDAN, WAGON, COUPE, CONVERTIBLE])('keeps a sedan of a %s model', (modelType) => {
    expect(vehicleBodyType(ad('de-1', SEDAN), modelType)).toBe(SEDAN);
  });
});
