import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { FindOptionsWhere, Repository } from 'typeorm';
import { Brand } from '../../entities/brand.entity';
import { Model, BodyType } from '../../entities/model.entity';
import { Vehicle } from '../../entities/vehicle.entity';

@Injectable()
export class BrandMatcherService {
  constructor(
    @InjectRepository(Brand)
    private readonly brandRepo: Repository<Brand>,
    @InjectRepository(Model)
    private readonly modelRepo: Repository<Model>,
    @InjectRepository(Vehicle)
    private readonly vehicleRepo: Repository<Vehicle>,
  ) {}

  async findOrCreateBrand(name: string): Promise<Brand> {
    const matches = await this.brandRepo
      .createQueryBuilder('brand')
      .where('LOWER(brand.name) = LOWER(:name)', { name })
      .getMany();
    let brand = await this.mostUsed(matches, (id) => ({ model: { brandId: id } }));
    if (!brand) {
      brand = this.brandRepo.create({ name });
      brand = await this.brandRepo.save(brand);
    }
    return brand;
  }

  async findOrCreateModel(
    brand: Brand,
    modelName: string,
    bodyType: BodyType | null,
    fuelType: string | null,
  ): Promise<Model> {
    const matches = await this.modelRepo
      .createQueryBuilder('model')
      .where('model.brandId = :brandId', { brandId: brand.id })
      .andWhere('LOWER(model.name) = LOWER(:name)', { name: modelName })
      .getMany();
    let model = await this.mostUsed(matches, (id) => ({ modelId: id }));

    if (!model) {
      model = this.modelRepo.create({
        brandId: brand.id,
        name: modelName,
        bodyType: bodyType ?? BodyType.SEDAN,
        fuelTypes: fuelType ? [fuelType] : [],
      });
      model = await this.modelRepo.save(model);
    } else {
      // Add fuel type if not already present
      const newFuel = !!fuelType && !model.fuelTypes.includes(fuelType);
      const newBodyType = !!bodyType && bodyType !== model.bodyType;
      if (newFuel) model.fuelTypes = [...model.fuelTypes, fuelType];
      if (newBodyType) model.bodyType = bodyType;
      if (newFuel || newBodyType) model = await this.modelRepo.save(model);
    }

    return model;
  }

  /** Of several spellings, the one with the most vehicles, then the lowest id. */
  private async mostUsed<T extends { id: number }>(
    matches: T[],
    vehiclesOf: (id: number) => FindOptionsWhere<Vehicle>,
  ): Promise<T | undefined> {
    if (matches.length < 2) return matches[0];
    const counted = await Promise.all(
      matches.map(async (match) => ({
        match,
        count: await this.vehicleRepo.count({ where: vehiclesOf(match.id) }),
      })),
    );
    counted.sort((a, b) => b.count - a.count || a.match.id - b.match.id);
    return counted[0].match;
  }
}
