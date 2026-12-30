import { Repository } from 'typeorm';
import { BrandMatcherService } from './brand-matcher.service';
import { Brand } from '../../entities/brand.entity';
import { BodyType, Model } from '../../entities/model.entity';
import { Vehicle } from '../../entities/vehicle.entity';

interface Row {
  id: number;
  name: string;
  brandId?: number;
  fuelTypes?: string[];
  vehicles: number;
}

/** Just enough of a repository: exact findOne, and a case-blind query builder */
function fakeRepo(rows: Row[]) {
  const save = jest.fn(async (row) => ({ id: 99, ...row }));
  return {
    save,
    create: (row: unknown) => row,
    findOne: async ({ where }: { where: Partial<Row> }) =>
      rows.find((r) => Object.entries(where).every(([k, v]) => r[k as keyof Row] === v)) ?? null,
    createQueryBuilder: () => {
      let params: { name?: string; brandId?: number } = {};
      const qb = {
        where: (_: string, p: object) => ((params = { ...params, ...p }), qb),
        andWhere: (_: string, p: object) => ((params = { ...params, ...p }), qb),
        getMany: async () =>
          rows.filter(
            (r) =>
              r.name.toLowerCase() === params.name?.toLowerCase() &&
              (params.brandId === undefined || r.brandId === params.brandId),
          ),
      };
      return qb;
    },
  };
}

function setup(brands: Row[], models: Row[] = []) {
  const brandRepo = fakeRepo(brands);
  const modelRepo = fakeRepo(models);
  const vehicleRepo = {
    count: async ({ where }: { where: { modelId?: number; model?: { brandId: number } } }) =>
      (where.model
        ? brands.find((b) => b.id === where.model!.brandId)
        : models.find((m) => m.id === where.modelId))!.vehicles,
  };
  const matcher = new BrandMatcherService(
    brandRepo as unknown as Repository<Brand>,
    modelRepo as unknown as Repository<Model>,
    vehicleRepo as unknown as Repository<Vehicle>,
  );
  return { matcher, brandRepo, modelRepo };
}

describe('BrandMatcherService', () => {
  it('matches a brand whatever its capitals', async () => {
    const { matcher, brandRepo } = setup([{ id: 1, name: 'Kia', vehicles: 3 }]);

    expect((await matcher.findOrCreateBrand('KIA')).id).toBe(1);
    expect(brandRepo.save).not.toHaveBeenCalled();
  });

  it('picks the spelling with the most vehicles, then the lowest id', async () => {
    const { matcher } = setup([
      { id: 1, name: 'KIA', vehicles: 33 },
      { id: 2, name: 'Kia', vehicles: 248 },
      { id: 3, name: 'BYD', vehicles: 5 },
      { id: 4, name: 'Byd', vehicles: 5 },
    ]);

    expect((await matcher.findOrCreateBrand('KIA')).id).toBe(2);
    expect((await matcher.findOrCreateBrand('Byd')).id).toBe(3);
  });

  it('matches a model of the same brand whatever its capitals', async () => {
    const { matcher, modelRepo } = setup(
      [],
      [
        { id: 1, brandId: 7, name: 'SPORTAGE', fuelTypes: ['petrol'], vehicles: 1 },
        { id: 2, brandId: 7, name: 'Sportage', fuelTypes: ['petrol'], vehicles: 9 },
        { id: 3, brandId: 8, name: 'sportage', fuelTypes: ['petrol'], vehicles: 50 },
      ],
    );

    const model = await matcher.findOrCreateModel({ id: 7 } as Brand, 'sportage', null, 'petrol');

    expect(model.id).toBe(2);
    expect(modelRepo.save).not.toHaveBeenCalled();
  });

  it('gives a model the known body type, and keeps it when none is known', async () => {
    const rows = [{ id: 1, brandId: 7, name: 'T-ROC', fuelTypes: ['petrol'], vehicles: 1, bodyType: 'sedan' }];
    const { matcher, modelRepo } = setup([], rows);
    const brand = { id: 7 } as Brand;

    expect((await matcher.findOrCreateModel(brand, 'T-Roc', null, 'petrol')).bodyType).toBe('sedan');
    expect(modelRepo.save).not.toHaveBeenCalled();
    await matcher.findOrCreateModel(brand, 'T-Roc', BodyType.SUV, 'petrol');
    expect(modelRepo.save).toHaveBeenCalledWith(expect.objectContaining({ id: 1, bodyType: 'suv' }));
  });

  it('leaves an unknown fuel type out of the model', async () => {
    const rows = [{ id: 1, brandId: 7, name: 'Golf 7', fuelTypes: ['petrol'], vehicles: 1 }];
    const { matcher, modelRepo } = setup([], rows);
    const brand = { id: 7 } as Brand;

    await matcher.findOrCreateModel(brand, 'Golf 7', null, null);
    expect(modelRepo.save).not.toHaveBeenCalled();
    expect((await matcher.findOrCreateModel(brand, 'Golf 8', null, null)).fuelTypes).toEqual([]);
  });

  it('makes a new model of unknown body type a sedan', async () => {
    const { matcher } = setup([]);

    const model = await matcher.findOrCreateModel({ id: 7 } as Brand, 'X', null, 'petrol');

    expect(model.bodyType).toBe('sedan');
  });
});
