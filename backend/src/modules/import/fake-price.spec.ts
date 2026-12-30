import { isFakePrice } from './fake-price';

describe('isFakePrice', () => {
  it.each([
    ['start of a phone number', 55111, null],
    ['start of a phone number', 53850, 90000],
    ['start of a phone number', 20873, null],
    ['repeated digit', 11111, null],
    ['repeated digit', 999999, null],
    ['counting up', 12345, null],
    ['counting up', 123456, null],
    ['repeated group', 123123, null],
    ['over a million', 18500000, null],
    ['same as the mileage', 103804, 103804],
    ['same as the mileage', 50000, 50000],
  ])('rejects %s: %i', (_reason, price, mileageKm) => {
    expect(isFakePrice(price, mileageKm)).toBe(true);
  });

  it.each([
    ['round price', 55000, 80000],
    ['round price', 22900, null],
    ['just under a round price', 27999, null],
    ['just under a round price', 54290, null],
    ['odd price that cannot be a mobile number', 64875, null],
    ['odd six-digit price', 181999, null],
  ])('accepts %s: %i', (_reason, price, mileageKm) => {
    expect(isFakePrice(price, mileageKm)).toBe(false);
  });
});
