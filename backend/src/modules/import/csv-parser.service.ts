import { Injectable } from '@nestjs/common';
import { parse } from 'csv-parse/sync';
import * as fs from 'fs';
import * as path from 'path';
import { isElectricOnly } from './electric-models';
import { isFakePrice } from './fake-price';
import { BodyType } from '../../entities/model.entity';

export interface NormalizedCarRow {
  sourceId: string;
  brand: string;
  model: string;
  trimName: string | null;
  fullName: string | null;
  year: number | null;
  condition: 'new' | 'used';
  price: number;
  mileageKm: number | null;
  /** null when the file doesn't say */
  fuelType: string | null;
  /** null when the file doesn't say */
  transmission: string | null;
  engineSize: string | null;
  horsepower: number | null;
  cvFiscal: number | null;
  /** null when the file doesn't say */
  bodyType: BodyType | null;
  color: string | null;
  features: string[];
  imageUrl: string | null;
  /** The ad's other photos; only 9annas gives more than one */
  moreImageUrls?: string[];
  sourceUrl: string | null;
  /** When the ad was posted; only 9annas tells */
  listedAt: Date | null;
}

export type CsvFormat = 'de' | 'tn_used' | 'tn_new' | 'tn_9annas';

// automobile.tn has blocked the used cars scraper since May 2026, so its list can be long out of date
const MAX_TN_USED_AGE_DAYS = 30;
// First photo of every dealer ad; the server refuses to show it
const DEALER_PHOTO = 'https://api.9annas.tn/';

@Injectable()
export class CsvParserService {
  parseFile(filePath: string, format: CsvFormat): NormalizedCarRow[] {
    if (!fs.existsSync(filePath)) {
      throw new Error(`CSV file not found: ${filePath}`);
    }

    const content = fs.readFileSync(filePath, 'utf-8');
    const rows: Record<string, string>[] = parse(content, {
      columns: true,
      skip_empty_lines: true,
      trim: true,
      relax_column_count: true,
    });

    switch (format) {
      case 'de':
        return rows.map((r) => this.normalizeDE(r)).filter((r): r is NormalizedCarRow => r !== null);
      case 'tn_used':
        return rows.map((r) => this.normalizeTnUsed(r)).filter((r): r is NormalizedCarRow => r !== null);
      case 'tn_new':
        return rows.map((r) => this.normalizeTnNew(r)).filter((r): r is NormalizedCarRow => r !== null);
      case 'tn_9annas':
        return rows.map((r) => this.normalizeTn9annas(r)).filter((r): r is NormalizedCarRow => r !== null);
    }
  }

  getMarketFiles(dataDir: string, marketCode: string): Array<{ path: string; format: CsvFormat }> {
    if (marketCode === 'de') {
      return [{ path: path.join(dataDir, 'de_cars.csv'), format: 'de' }];
    }
    if (marketCode === 'tn') {
      return [
        { path: path.join(dataDir, 'tn_used_cars.csv'), format: 'tn_used' },
        { path: path.join(dataDir, 'tn_new_cars.csv'), format: 'tn_new' },
        { path: path.join(dataDir, '9annas_tn_used_cars.csv'), format: 'tn_9annas' },
      ];
    }
    return [];
  }

  private normalizeDE(row: Record<string, string>): NormalizedCarRow | null {
    const price = parseFloat(row.price_eur);
    if (!price || !row.make) return null;

    return {
      sourceId: row.id || `de-${row.listing_url}`,
      brand: row.make,
      model: row.model || '',
      trimName: row.variant || null,
      fullName: row.full_name || null,
      year: row.year ? parseInt(row.year, 10) : null,
      condition: row.condition === 'new' ? 'new' : 'used',
      price,
      mileageKm: row.mileage_km ? parseInt(row.mileage_km, 10) : null,
      fuelType: this.normalizeFuelType(row.fuel_type),
      transmission: this.normalizeTransmission(row.transmission),
      engineSize: row.engine_cc ? `${row.engine_cc}cc` : null,
      horsepower: row.power_hp ? parseInt(row.power_hp, 10) : null,
      cvFiscal: null,
      bodyType: this.normalizeBodyType(row.body_type),
      color: row.color_exterior || null,
      features: this.mergeFeatureStrings(row.features, row.safety_features, row.comfort_features),
      imageUrl: row.image_url || null,
      sourceUrl: row.listing_url || null,
      listedAt: null,
    };
  }

  private normalizeTnUsed(row: Record<string, string>): NormalizedCarRow | null {
    const price = parseFloat(row.price_tnd);
    if (!price || !row.brand) return null;
    if (this.daysSince(row.scraped_at) > MAX_TN_USED_AGE_DAYS) return null;

    // Clean the brand name (e.g., "GWM" stays, "Mercedes-Benz" stays)
    const brand = row.brand;
    // Model often repeats brand, clean it
    let model = row.model || '';
    if (model.startsWith(brand + ' ')) {
      model = model.substring(brand.length + 1);
    }

    return {
      sourceId: `tn-used-${row.id}`,
      brand,
      model,
      trimName: null,
      fullName: row.full_name || null,
      year: row.year ? parseInt(row.year, 10) : null,
      condition: 'used',
      price,
      mileageKm: row.mileage_km ? parseInt(row.mileage_km, 10) : null,
      fuelType: this.normalizeFuelType(row.fuel_type),
      transmission: this.normalizeTransmission(row.transmission),
      engineSize: null,
      horsepower: row.cv_din ? parseInt(row.cv_din, 10) : null,
      cvFiscal: row.cv_fiscal ? parseInt(row.cv_fiscal, 10) : null,
      bodyType: this.normalizeBodyType(row.body_type),
      color: row.color_exterior || null,
      features: this.mergeFeatureStrings(
        row.equipment_safety,
        row.equipment_interior,
        row.equipment_exterior,
        row.equipment_functional,
      ),
      imageUrl: row.image_url || null,
      sourceUrl: row.url || null,
      listedAt: null,
    };
  }

  private normalizeTnNew(row: Record<string, string>): NormalizedCarRow | null {
    const price = parseFloat(row.price_tnd);
    if (!price || !row.brand) return null;

    return {
      sourceId: `tn-new-${row.id}`,
      brand: row.brand,
      model: row.model || '',
      trimName: row.trim || null,
      fullName: row.full_name || null,
      year: new Date().getFullYear(),
      condition: 'new',
      price,
      mileageKm: 0,
      fuelType: this.normalizeFuelType(row.fuel_type),
      transmission: this.normalizeTransmission(row.transmission),
      engineSize: row.engine_cc ? `${row.engine_cc}cc` : null,
      horsepower: row.cv_din ? parseInt(row.cv_din, 10) : null,
      cvFiscal: row.cv_fiscal ? parseInt(row.cv_fiscal, 10) : null,
      bodyType: this.normalizeBodyType(row.body_type),
      color: null,
      features: this.mergeFeatureStrings(
        row.equipment_safety,
        row.equipment_driving_aids,
        row.equipment_exterior,
        row.equipment_audio,
        row.equipment_interior,
        row.equipment_functional,
      ),
      imageUrl: row.thumbnail || row.image_url || null,
      sourceUrl: row.url || null,
      listedAt: null,
    };
  }

  private normalizeTn9annas(row: Record<string, string>): NormalizedCarRow | null {
    const price = parseFloat(row.price_tnd);
    if (!price || !row.brand || !row.id) return null;

    const mileageKm = row.mileage_km ? parseInt(row.mileage_km, 10) : null;
    const year = row.year ? parseInt(row.year, 10) : null;
    // Dealer-feed cars have exact but real prices; only seller-typed ones need the check.
    const isDealerFeed = row.images?.startsWith(DEALER_PHOTO);
    if (!isDealerFeed && isFakePrice(price, mileageKm, year)) return null;

    const fuelType =
      this.normalizeFuelType(row.fuel_type) ??
      (isElectricOnly(row.brand, row.model || '') ? 'electric' : null);

    const [photo, ...moreImageUrls] = this.listPhotos(row.images);

    return {
      sourceId: `tn-9annas-${row.id}`,
      brand: row.brand,
      model: row.model || '',
      trimName: null,
      fullName: row.full_name || null,
      year,
      condition: 'used',
      price,
      mileageKm,
      fuelType,
      transmission:
        this.normalizeTransmission(row.transmission) ?? (fuelType === 'electric' ? 'automatic' : null),
      engineSize: row.cylindree || null,
      // 9annas.tn only provides cv_fiscal (tax HP), NOT real horsepower.
      horsepower: null,
      cvFiscal: row.cv_fiscal ? parseInt(row.cv_fiscal, 10) : null,
      bodyType: this.normalizeBodyType(row.body_type),
      color: row.color_exterior || null,
      features: [],
      // 9annas deletes its thumbnails after a while; the original photos stay up.
      imageUrl: photo || row.thumbnail || null,
      moreImageUrls,
      // 9annas only collects ads from other sites
      sourceUrl: row.original_url || this.build9annasUrl(row),
      listedAt: this.parseDate(row.listing_date),
    };
  }

  private build9annasUrl(row: Record<string, string>): string | null {
    if (!row.id) return row.url || null;
    const locationSlug = this.slugify(row.governorate || row.location || '') || 'tunisie';
    const titleSlug =
      this.slugify(row.full_name || `${row.brand || ''} ${row.model || ''}`) || 'annonce';
    return `https://9annas.tn/details/${locationSlug}/auto-moto-1/${titleSlug}-${row.id}`;
  }

  /** NaN, which is over no limit, when the date is missing */
  private daysSince(date: string | undefined): number {
    return (Date.now() - new Date(date ?? '').getTime()) / 86_400_000;
  }

  private parseDate(raw: string | undefined): Date | null {
    const date = new Date(raw ?? '');
    return Number.isNaN(date.getTime()) ? null : date;
  }

  private withoutAccents(value: string): string {
    return value.normalize('NFD').replace(/[\u0300-\u036f]/g, '');
  }

  private slugify(value: string): string {
    return this.withoutAccents(value)
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '');
  }

  private listPhotos(raw: string | undefined): string[] {
    const photos = (raw ?? '').split(';').map((photo) => photo.trim());
    return photos.filter((photo) => photo && !photo.startsWith(DEALER_PHOTO));
  }

  private normalizeFuelType(raw: string | undefined): string | null {
    // Some files write "Electrique", others "Électrique"
    const lower = this.withoutAccents(raw ?? '').toLowerCase().trim();
    const has = (...words: string[]) => words.some((word) => lower.includes(word));

    if (has('diesel', 'gazole')) return 'diesel';
    if (has('hybrid')) return 'hybrid';
    if (has('electri')) return 'electric';
    if (has('lpg', 'gpl')) return 'lpg';
    if (has('essence', 'petrol') || /^ess\b/.test(lower)) return 'petrol';
    return null;
  }

  private normalizeTransmission(raw: string | undefined): string | null {
    const lower = (raw ?? '').toLowerCase();
    if (lower.includes('auto')) return 'automatic';
    if (lower.includes('manu')) return 'manual';
    return null;
  }

  private normalizeBodyType(raw: string | undefined): BodyType | null {
    const lower = (raw ?? '').toLowerCase().trim();
    const has = (...words: string[]) => words.some((word) => lower.includes(word));

    if (has('suv', 'crossover') || /4\s*[x×]\s*4/.test(lower)) return BodyType.SUV;
    if (has('hatch', 'citadine', 'compacte', 'kleinwagen')) return BodyType.HATCHBACK;
    if (has('break', 'wagon', 'kombi')) return BodyType.WAGON;
    if (has('van', 'monospace', 'ludospace', 'minibus', 'utilitaire')) return BodyType.MINIVAN;
    if (has('coupe', 'coupé')) return BodyType.COUPE;
    if (has('cabrio', 'convert', 'roadster')) return BodyType.CONVERTIBLE;
    if (has('pickup', 'pick-up', 'pick up')) return BodyType.PICKUP;
    if (has('limousine', 'berline', 'sedan')) return BodyType.SEDAN;
    return null;
  }

  private mergeFeatureStrings(...fields: (string | undefined)[]): string[] {
    const features: string[] = [];
    for (const field of fields) {
      if (!field) continue;
      // Split by semicolons (TN format) or commas
      const items = field.includes(';') ? field.split(';') : field.split(',');
      for (const item of items) {
        const trimmed = item.trim();
        if (trimmed) features.push(trimmed);
      }
    }
    return features;
  }
}
