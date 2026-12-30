import { isElectricOnly } from './electric-models';

describe('isElectricOnly', () => {
  it.each([
    ['Audi', 'E-tron'],
    ['Audi', 'Q4 E-tron'],
    ['Audi', 'Q8 E-tron'],
    ['BMW', 'i4'],
    ['BMW', 'iX1'],
    ['BYD', 'Dolphin Surf'],
    ['BYD', 'Sealion 7'],
    ['Hyundai', 'Ioniq 5'],
    ['KIA', 'EV9'],
    ['Mercedes-Benz', 'EQE Berline'],
    ['Nissan', 'Leaf'],
    ['Peugeot', 'E-208'],
    ['Porsche', 'Taycan Cross Turismo'],
    ['Tesla', 'Model Y'],
    ['Toyota', 'BZ4X'],
  ])('%s %s', (brand, model) => {
    expect(isElectricOnly(brand, model)).toBe(true);
  });

  it.each([
    ['Audi', 'A3 E-tron'],
    ['BMW', 'X1'],
    ['BYD', 'Song Plus'],
    ['Hyundai', 'Ioniq'],
    ['Hyundai', 'i20'],
    ['Mercedes-Benz', 'Classe E'],
    ['MG', 'e-HS'],
    ['Nissan', 'Qashqai e-Power'],
    ['Peugeot', '208'],
    ['Porsche', 'Cayenne E-Hybrid'],
    ['Volkswagen', ''],
  ])('not %s %s, which also exists with an engine', (brand, model) => {
    expect(isElectricOnly(brand, model)).toBe(false);
  });
});
