import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, In, SelectQueryBuilder } from 'typeorm';
import { Vehicle } from '../../entities/vehicle.entity';
import { Market } from '../../entities/market.entity';
import { BODY_TYPE_SQL } from '../../common/body-type';
import {
  SearchVehiclesDto,
  VehicleSortOption,
} from './dto/search-vehicles.dto';
import {
  PaginatedResponse,
  paginate,
} from '../../common/dto/pagination.dto';

type VehicleFilters = Omit<SearchVehiclesDto, 'page' | 'limit'>;

@Injectable()
export class VehiclesService {
  constructor(
    @InjectRepository(Vehicle)
    private readonly vehicleRepo: Repository<Vehicle>,
    @InjectRepository(Market)
    private readonly marketRepo: Repository<Market>,
  ) {}

  async search(query: SearchVehiclesDto): Promise<PaginatedResponse<Vehicle>> {
    const qb = await this.buildSearch(query);

    const skip = (query.page - 1) * query.limit;
    qb.skip(skip).take(query.limit);

    const [data, total] = await qb.getManyAndCount();
    return paginate(data, total, query.page, query.limit);
  }

  /** Every matching car, with only the fields that ScoringService reads. */
  async findAllMatching(query: VehicleFilters): Promise<Vehicle[]> {
    const qb = await this.buildSearch(query);
    return qb
      .select([
        'v.id',
        'v.price',
        'v.year',
        'v.fuelType',
        'v.transmission',
        'v.bodyType',
        'model.id',
        'model.bodyType',
      ])
      .getMany();
  }

  async findInOrder(ids: number[]): Promise<Vehicle[]> {
    const vehicles = await this.vehicleRepo.find({
      where: { id: In(ids) },
      relations: ['model', 'model.brand', 'market'],
    });
    const byId = new Map(vehicles.map((v) => [v.id, v]));
    return ids.flatMap((id) => byId.get(id) ?? []);
  }

  private async buildSearch(
    query: VehicleFilters,
  ): Promise<SelectQueryBuilder<Vehicle>> {
    const market = await this.marketRepo.findOne({
      where: { code: query.market },
    });
    if (!market) {
      throw new NotFoundException(`Market not found: ${query.market}`);
    }

    const qb = this.vehicleRepo
      .createQueryBuilder('v')
      .leftJoinAndSelect('v.model', 'model')
      .leftJoinAndSelect('model.brand', 'brand')
      .leftJoinAndSelect('v.market', 'market')
      .where('v.marketId = :marketId', { marketId: market.id })
      .andWhere('v.isAvailable = true');

    if (query.condition) {
      qb.andWhere('v.condition = :condition', { condition: query.condition });
    }

    if (query.minPrice !== undefined) {
      qb.andWhere('v.price >= :minPrice', { minPrice: query.minPrice });
    }

    if (query.maxPrice !== undefined) {
      qb.andWhere('v.price <= :maxPrice', { maxPrice: query.maxPrice });
    }

    if (query.bodyType?.length) {
      qb.andWhere(`${BODY_TYPE_SQL} IN (:...bodyTypes)`, { bodyTypes: query.bodyType });
    }

    if (query.fuelType) {
      qb.andWhere('v.fuelType = :fuelType', { fuelType: query.fuelType });
    }

    if (query.transmission) {
      qb.andWhere('v.transmission = :transmission', {
        transmission: query.transmission,
      });
    }

    if (query.brandId) {
      qb.andWhere('model.brandId = :brandId', { brandId: query.brandId });
    }

    if (query.modelId) {
      qb.andWhere('v.modelId = :modelId', { modelId: query.modelId });
    }

    switch (query.sort) {
      case VehicleSortOption.PRICE_ASC:
        qb.orderBy('v.price', 'ASC');
        break;
      case VehicleSortOption.PRICE_DESC:
        qb.orderBy('v.price', 'DESC');
        break;
      case VehicleSortOption.YEAR_ASC:
        qb.orderBy('v.year', 'ASC', 'NULLS LAST');
        break;
      case VehicleSortOption.YEAR_DESC:
        qb.orderBy('v.year', 'DESC', 'NULLS LAST');
        break;
      default:
        qb.orderBy('v.price', 'ASC');
    }
    // Keeps cars with the same price or year in place from page to page
    qb.addOrderBy('v.id', 'ASC');

    return qb;
  }

  async findById(id: number): Promise<Vehicle> {
    const vehicle = await this.vehicleRepo.findOne({
      where: { id },
      relations: ['model', 'model.brand', 'market'],
    });
    if (!vehicle) {
      throw new NotFoundException(`Vehicle not found: ${id}`);
    }
    return vehicle;
  }

  /** The cars among these ids that are still listed, in the order given. */
  async findAvailable(ids: number[]): Promise<Vehicle[]> {
    if (ids.length === 0) return [];
    const vehicles = await this.vehicleRepo.find({
      where: { id: In(ids), isAvailable: true },
      relations: ['model', 'model.brand', 'market'],
    });
    const byId = new Map(vehicles.map((v) => [v.id, v]));
    return ids.flatMap((id) => byId.get(id) ?? []);
  }

  async compare(ids: number[]): Promise<Vehicle[]> {
    const vehicles = await this.vehicleRepo.find({
      where: { id: In(ids) },
      relations: ['model', 'model.brand', 'market'],
    });
    if (vehicles.length === 0) {
      throw new NotFoundException('No vehicles found for the given IDs');
    }
    return vehicles;
  }
}
