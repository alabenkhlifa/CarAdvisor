import { IsString, IsOptional, IsInt, IsEnum, IsBoolean, Min, Max } from 'class-validator';
import { Type } from 'class-transformer';
import { IsBodyTypes } from './body-types';
import { BodyType } from '../../../entities/model.entity';
import { VehicleSortOption } from './search-vehicles.dto';

export class RecommendDto {
  @IsString()
  market!: string;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(0)
  minPrice?: number;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(0)
  maxPrice?: number;

  /** No limit on that side; minPrice and maxPrice then only serve for scoring */
  @IsOptional()
  @IsBoolean()
  openMin?: boolean;

  @IsOptional()
  @IsBoolean()
  openMax?: boolean;

  @IsOptional()
  @IsString()
  condition?: string;

  @IsBodyTypes()
  bodyType?: BodyType[];

  @IsOptional()
  @IsString()
  fuelType?: string;

  @IsOptional()
  @IsString()
  transmission?: string;

  @IsOptional()
  @IsString()
  brandName?: string;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  brandId?: number;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  modelId?: number;

  @IsOptional()
  @IsEnum(VehicleSortOption)
  sort?: VehicleSortOption;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  page: number = 1;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(50)
  limit: number = 9;
}
