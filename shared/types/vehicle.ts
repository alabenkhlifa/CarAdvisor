import { Model, BodyType } from './brand';
import { Market } from './market';

export type VehicleCondition = 'new' | 'used';
export type FuelType = 'petrol' | 'diesel' | 'hybrid' | 'electric' | 'lpg';
export type Transmission = 'manual' | 'automatic';
export type VehicleSort = 'price_asc' | 'price_desc' | 'year_desc' | 'year_asc' | 'relevance';

export interface Vehicle {
  id: number;
  modelId: number;
  model?: Model;
  marketId: number;
  market?: Market;
  /** The car's own; when null the model's applies */
  bodyType: BodyType | null;
  trimName: string | null;
  year: number | null;
  condition: VehicleCondition;
  price: number;
  mileageKm: number | null;
  /** null when the ad doesn't say */
  fuelType: string | null;
  /** null when the ad doesn't say */
  transmission: string | null;
  engineSize: string | null;
  horsepower: number | null;
  cvFiscal: number | null;
  color: string | null;
  features: Record<string, boolean> | null;
  imageUrl: string | null;
  /** The ad's other photos, after imageUrl */
  moreImageUrls: string[];
  sourceUrl: string | null;
  sourceId: string;
  isAvailable: boolean;
  listedAt: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface VehicleFilter {
  market: string;
  condition?: VehicleCondition;
  minPrice?: number;
  maxPrice?: number;
  bodyType?: string;
  fuelType?: string;
  transmission?: string;
  brandId?: number;
  modelId?: number;
  sort?: VehicleSort;
  page?: number;
  limit?: number;
}

export interface PaginatedResponse<T> {
  data: T[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}
