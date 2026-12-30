import { VehiclesController } from './vehicles.controller';
import { VehiclesService } from './vehicles.service';
import { ScoringService } from './scoring.service';
import { VehicleSortOption } from './dto/search-vehicles.dto';
import { RecommendDto } from './dto/recommend.dto';
import { Vehicle } from '../../entities/vehicle.entity';
import { BodyType } from '../../entities/model.entity';
import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';
import { SearchVehiclesDto } from './dto/search-vehicles.dto';
import { VehiclesByIdsDto } from './dto/vehicles-by-ids.dto';

describe('VehiclesController recommend', () => {
  // Cheapest first, though the newer car would score higher
  const cars = [
    { id: 1, price: 10000, year: 1999 },
    { id: 2, price: 20000, year: new Date().getFullYear() },
  ] as unknown as Vehicle[];
  const search = jest.fn();
  const findAllMatching = jest.fn();
  const findInOrder = jest.fn();
  const controller = new VehiclesController(
    { search, findAllMatching, findInOrder } as unknown as VehiclesService,
    new ScoringService(),
  );
  const request = (extra: Partial<RecommendDto>) =>
    ({ market: 'tn', page: 2, limit: 9, ...extra }) as RecommendDto;

  beforeEach(() => {
    search.mockReset();
    search.mockResolvedValue({ data: cars, total: 5026, page: 2, limit: 9, totalPages: 559 });
  });

  it('keeps the order the user chose, over all matching cars', async () => {
    const result = await controller.recommend(request({ sort: VehicleSortOption.PRICE_ASC }));

    expect(search).toHaveBeenCalledWith(
      expect.objectContaining({ sort: 'price_asc', page: 2, limit: 9 }),
    );
    expect(result.data.map((v) => v.id)).toEqual([1, 2]);
    expect(result.total).toBe(5026);
  });

  it('scores every matching car when no sort is chosen', async () => {
    const old = Array.from({ length: 600 }, (_, i) => ({ id: i + 1, price: 10000, year: 1999 }));
    const best = { id: 601, price: 20000, year: new Date().getFullYear() };
    findAllMatching.mockResolvedValue([...old, best]);
    findInOrder.mockImplementation(async (ids: number[]) => ids.map((id) => ({ id })));

    const result = await controller.recommend(request({ page: 1 }));

    expect(result.data).toHaveLength(9);
    expect(result.data[0].id).toBe(601);
    expect(result.total).toBe(601);
    expect(result.totalPages).toBe(67);
  });
});

describe('body type filter', () => {
  const parse = async (bodyType: unknown) => {
    for (const Dto of [RecommendDto, SearchVehiclesDto] as const) {
      const dto = plainToInstance(Dto as typeof RecommendDto, { market: 'tn', bodyType });
      if ((await validate(dto)).length > 0) return 'invalid';
    }
    return plainToInstance(RecommendDto, { market: 'tn', bodyType }).bodyType;
  };

  it('takes one or several body types', async () => {
    expect(await parse('suv')).toEqual(['suv']);
    expect(await parse(['suv', 'sedan'])).toEqual(['suv', 'sedan']);
    expect(await parse('suv,sedan')).toEqual(['suv', 'sedan']);
    expect(await parse(undefined)).toBeUndefined();
  });

  it('rejects unknown body types', async () => {
    expect(await parse('boat')).toBe('invalid');
    expect(await parse(['suv', 'boat'])).toBe('invalid');
  });

  it('scores each chosen body type as a match', () => {
    const car = (id: number, bodyType: string) =>
      ({ id, price: 1, fuelType: 'petrol', transmission: 'manual', model: { bodyType } }) as unknown as Vehicle;

    const scored = new ScoringService().scoreVehicles(
      [car(1, 'coupe'), car(2, 'sedan'), car(3, 'suv')],
      { bodyType: [BodyType.SUV, BodyType.SEDAN] },
    );

    expect(scored.map((v) => v.id)).toEqual([2, 3, 1]);
    expect(scored[0].score).toBe(scored[1].score);
    expect(scored[1].score).toBeGreaterThan(scored[2].score);
  });

  it('filters the query on every chosen body type', async () => {
    const qb: Record<string, jest.Mock> = {};
    for (const method of ['leftJoinAndSelect', 'where', 'andWhere', 'orderBy', 'addOrderBy', 'skip', 'take']) {
      qb[method] = jest.fn(() => qb);
    }
    qb.getManyAndCount = jest.fn(async () => [[], 0]);
    const service = new VehiclesService(
      { createQueryBuilder: () => qb } as never,
      { findOne: async () => ({ id: 1 }) } as never,
    );

    await service.search({ market: 'tn', page: 1, limit: 9, bodyType: [BodyType.SUV, BodyType.SEDAN] });

    // The car's own type, or the model's for a car that has none
    expect(qb.andWhere).toHaveBeenCalledWith(
      'COALESCE(v."bodyType"::text, model."bodyType"::text) IN (:...bodyTypes)',
      { bodyTypes: ['suv', 'sedan'] },
    );
  });

  it("scores the car's own body type before the model's", () => {
    const car = (id: number, bodyType: string | null) =>
      ({ id, price: 1, fuelType: 'petrol', transmission: 'manual', bodyType, model: { bodyType: 'sedan' } }) as unknown as Vehicle;

    const scored = new ScoringService().scoreVehicles(
      [car(1, null), car(2, 'wagon')],
      { bodyType: [BodyType.WAGON] },
    );

    expect(scored.map((v) => v.id)).toEqual([2, 1]);
  });
});

describe('cars by id', () => {
  it('returns the cars still listed, in the order asked', async () => {
    const find = jest.fn(async () => [{ id: 1 }, { id: 3 }]);
    const service = new VehiclesService({ find } as never, {} as never);

    const result = await service.findAvailable([3, 2, 1]);

    expect(result.map((v) => v.id)).toEqual([3, 1]);
    expect(find).toHaveBeenCalledWith(
      expect.objectContaining({ where: expect.objectContaining({ isAvailable: true }) }),
    );
  });

  it('takes far more ids than the comparison does', async () => {
    const errors = async (ids: unknown) =>
      (await validate(plainToInstance(VehiclesByIdsDto, { ids }))).length;

    expect(await errors(Array.from({ length: 500 }, (_, i) => i + 1))).toBe(0);
    expect(await errors(Array.from({ length: 501 }, (_, i) => i + 1))).toBe(1);
    expect(await errors(['a'])).toBe(1);
  });
});
