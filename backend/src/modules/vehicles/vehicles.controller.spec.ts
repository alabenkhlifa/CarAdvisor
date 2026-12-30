import { VehiclesController } from './vehicles.controller';
import { VehiclesService } from './vehicles.service';
import { ScoringService } from './scoring.service';
import { VehicleSortOption } from './dto/search-vehicles.dto';
import { RecommendDto } from './dto/recommend.dto';
import { Vehicle } from '../../entities/vehicle.entity';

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
