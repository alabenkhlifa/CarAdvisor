import * as fs from 'fs';
import * as os from 'os';
import * as path from 'path';
import { CsvParserService } from './csv-parser.service';

describe('CsvParserService', () => {
  const service = new CsvParserService();

  const parsePrivate = <T extends string | null>(method: string, raw: string) =>
    (service as unknown as Record<string, (v: string | undefined) => T>)[method](raw);

  describe('normalizeFuelType', () => {
    it.each([
      ['Diesel', 'diesel'],
      ['gazole', 'diesel'],
      ['Electric', 'electric'],
      ['Électrique', 'electric'],
      ['Electrique', 'electric'],
      ['Hybride électrique', 'hybrid'],
      ['Hybride', 'hybrid'],
      ['GPL', 'lpg'],
      ['Essence', 'petrol'],
      ['ESS', 'petrol'],
      ['Essence et Gaz LGP!!!!!!!', 'petrol'],
      ['petrol', 'petrol'],
      ['', null],
      ['Dle', null],
    ])('%s -> %s', (input, expected) => {
      expect(parsePrivate('normalizeFuelType', input)).toBe(expected);
    });
  });

  describe('normalizeTransmission', () => {
    it.each([
      ['Automatique', 'automatic'],
      ['Automatic', 'automatic'],
      ['Manual', 'manual'],
      ['Manuelle', 'manual'],
      ['6 Manuelle', 'manual'],
      ['', null],
    ])('%s -> %s', (input, expected) => {
      expect(parsePrivate('normalizeTransmission', input)).toBe(expected);
    });
  });

  describe('normalizeBodyType', () => {
    it.each([
      ['SUV', 'suv'],
      ['crossover', 'suv'],
      ['Citadine', 'hatchback'],
      ['Break', 'wagon'],
      ['Monospace', 'minivan'],
      ['Coupé', 'coupe'],
      ['Cabriolet', 'convertible'],
      ['Berline', 'sedan'],
      ['4 x 4', 'suv'],
      ['4×4', 'suv'],
      ['4x4', 'suv'],
      ['4×4Carburant: diezel', 'suv'],
      ['SUV/Geländewagen/Pickup', 'suv'],
      ['Pick up', 'pickup'],
      ['Kleinwagen', 'hatchback'],
      ['Minibus', 'minivan'],
      ['Utilitaire', 'minivan'],
      ['Autres', null],
      ['Sonstige', null],
      ['', null],
      ['unknown thing', null],
    ])('%s -> %s', (input, expected) => {
      expect(parsePrivate('normalizeBodyType', input)).toBe(expected);
    });
  });

  describe('parseFile tn_new', () => {
    let tmpDir: string;
    let csvPath: string;

    beforeAll(() => {
      tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'csv-parser-'));
      csvPath = path.join(tmpDir, 'tn_new.csv');
      fs.writeFileSync(
        csvPath,
        [
          'id,brand,model,trim,price_tnd,engine_cc,cv_din,cv_fiscal,fuel_type,transmission,body_type',
          '1,Peugeot,208,Active,68500,1199,82,6,Essence,Manuelle,Citadine',
          ',Peugeot,208,,0,,,,,,', // missing price/brand → dropped
        ].join('\n'),
      );
    });

    afterAll(() => fs.rmSync(tmpDir, { recursive: true, force: true }));

    it('normalizes tn_new rows and drops invalid ones', () => {
      const rows = service.parseFile(csvPath, 'tn_new');
      expect(rows).toHaveLength(1);
      expect(rows[0]).toMatchObject({
        sourceId: 'tn-new-1',
        brand: 'Peugeot',
        model: '208',
        trimName: 'Active',
        condition: 'new',
        price: 68500,
        mileageKm: 0,
        fuelType: 'petrol',
        transmission: 'manual',
        horsepower: 82,
        cvFiscal: 6,
        bodyType: 'hatchback',
      });
    });
  });

  describe('9annas', () => {
    const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'csv-9annas-'));
    const csvPath = path.join(tmpDir, '9annas_tn_used_cars.csv');

    beforeAll(() => {
      fs.writeFileSync(
        csvPath,
        [
          'id,brand,model,price_tnd,thumbnail,images',
          '1,Seat,Arona,50000,https://thumb/1.jpg,https://photo/1a; https://photo/1b',
          '2,Seat,Ibiza,40000,https://thumb/2.jpg,',
        ].join('\n'),
      );
    });

    afterAll(() => fs.rmSync(tmpDir, { recursive: true, force: true }));

    it('prefers the original photo over the short-lived thumbnail', () => {
      const rows = service.parseFile(csvPath, 'tn_9annas');
      expect(rows.map((r) => r.imageUrl)).toEqual(['https://photo/1a', 'https://thumb/2.jpg']);
    });

    it('drops cars whose price is a phone number, but trusts the dealer feed', () => {
      const pricesPath = path.join(tmpDir, 'prices.csv');
      fs.writeFileSync(
        pricesPath,
        [
          'id,brand,model,price_tnd,mileage_km,images',
          '1,Audi,Q3,55111,,https://photo/1',
          '2,Hyundai,i20,55111,47000,https://api.9annas.tn/img?id=2',
          '3,Seat,Arona,64500,,https://photo/3',
        ].join('\n'),
      );
      const rows = service.parseFile(pricesPath, 'tn_9annas');
      expect(rows.map((r) => r.sourceId)).toEqual(['tn-9annas-2', 'tn-9annas-3']);
    });
  });

  describe('parseFile tn_used', () => {
    it('leaves out cars not checked for over a month, which may be sold', () => {
      const file = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'csv-tn-used-')), 'tn_used.csv');
      const daysAgo = (days: number) => new Date(Date.now() - days * 86_400_000).toISOString();
      fs.writeFileSync(
        file,
        [
          'id,brand,model,price_tnd,scraped_at',
          `1,Audi,Q3,120000,${daysAgo(29)}`,
          `2,Audi,Q3,120000,${daysAgo(31)}`,
        ].join('\n'),
      );

      expect(service.parseFile(file, 'tn_used').map((r) => r.sourceId)).toEqual(['tn-used-1']);
    });
  });

  describe('getMarketFiles', () => {
    it('returns DE file for de market', () => {
      const files = service.getMarketFiles('/data', 'de');
      expect(files).toEqual([{ path: '/data/de_cars.csv', format: 'de' }]);
    });

    it('returns TN files for tn market', () => {
      const files = service.getMarketFiles('/data', 'tn');
      expect(files.map((f) => f.format)).toEqual(['tn_used', 'tn_new', 'tn_9annas']);
    });

    it('returns empty for unknown market', () => {
      expect(service.getMarketFiles('/data', 'us')).toEqual([]);
    });
  });

  describe('parseFile tn_9annas', () => {
    it('leaves an unknown gearbox out, except for electric cars, which are all automatic', () => {
      const file = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'csv-9annas-')), '9annas.csv');
      fs.writeFileSync(
        file,
        [
          'id,brand,model,price_tnd,fuel_type,transmission',
          '1,Kia,Rio,40000,Essence,',
          '2,Audi,E-tron,170000,,',
          '3,Kia,Rio,40000,Essence,Manuelle',
        ].join('\n'),
      );

      const rows = service.parseFile(file, 'tn_9annas');

      expect(rows.map((r) => r.transmission)).toEqual([null, 'automatic', 'manual']);
    });

    it('skips the dealer photo link that 9annas refuses to show', () => {
      const file = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'csv-9annas-')), '9annas.csv');
      fs.writeFileSync(
        file,
        [
          'id,brand,model,price_tnd,thumbnail,images',
          '1,Kia,Rio,40000,https://thumb/1,https://api.9annas.tn/img?id=1; https://photo/1',
          '2,Kia,Rio,40000,https://thumb/2,https://api.9annas.tn/img?id=2',
        ].join('\n'),
      );

      const rows = service.parseFile(file, 'tn_9annas');

      expect(rows.map((r) => r.imageUrl)).toEqual(['https://photo/1', 'https://thumb/2']);
    });

    it('keeps every other photo of the ad, in order', () => {
      const file = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'csv-9annas-')), '9annas.csv');
      fs.writeFileSync(
        file,
        [
          'id,brand,model,price_tnd,thumbnail,images',
          '1,Kia,Rio,40000,https://thumb/1,https://api.9annas.tn/img?id=1; https://photo/1; https://photo/2; https://photo/3',
          '2,Kia,Rio,40000,https://thumb/2,https://photo/4',
          '3,Kia,Rio,40000,https://thumb/3,',
        ].join('\n'),
      );

      const rows = service.parseFile(file, 'tn_9annas');

      expect(rows.map((r) => [r.imageUrl, r.moreImageUrls])).toEqual([
        ['https://photo/1', ['https://photo/2', 'https://photo/3']],
        ['https://photo/4', []],
        ['https://thumb/3', []],
      ]);
    });

    it('links to the original ad, or to 9annas when its address is not known', () => {
      const file = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'csv-9annas-')), '9annas.csv');
      fs.writeFileSync(
        file,
        [
          'id,brand,model,price_tnd,governorate,original_url',
          '1,Kia,Rio,40000,Tunis,https://www.tayara.tn/item/abc/',
          '2,Kia,Rio,40000,Tunis,',
        ].join('\n'),
      );

      const rows = service.parseFile(file, 'tn_9annas');

      expect(rows.map((r) => r.sourceUrl)).toEqual([
        'https://www.tayara.tn/item/abc/',
        'https://9annas.tn/details/tunis/auto-moto-1/kia-rio-2',
      ]);
    });

    it('reads when the ad was posted', () => {
      const file = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'csv-9annas-')), '9annas.csv');
      fs.writeFileSync(
        file,
        [
          'id,brand,model,price_tnd,listing_date',
          '1,Kia,Rio,40000,2026-12-07T15:31:23',
          '2,Kia,Rio,40000,',
          '3,Kia,Rio,40000,hier',
        ].join('\n'),
      );

      const rows = service.parseFile(file, 'tn_9annas');

      expect(rows.map((r) => r.listedAt)).toEqual([new Date('2026-12-07T15:31:23'), null, null]);
    });

    it('knows an electric-only model without its fuel type, and leaves other cars without one', () => {
      const file = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'csv-9annas-')), '9annas.csv');
      fs.writeFileSync(
        file,
        [
          'id,brand,model,price_tnd,fuel_type',
          '1,Mercedes-Benz,EQA,160000,',
          '2,Mercedes-Benz,Classe A,90000,',
          '3,Mercedes-Benz,Classe A,90000,Diesel',
        ].join('\n'),
      );

      const rows = service.parseFile(file, 'tn_9annas');

      expect(rows.map((r) => r.fuelType)).toEqual(['electric', null, 'diesel']);
    });

    it('drops a recent car with an impossible price, unless the dealer feed sent it', () => {
      const file = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'csv-9annas-')), '9annas.csv');
      fs.writeFileSync(
        file,
        [
          'id,brand,model,year,price_tnd,images',
          '1,BMW,X3,2023,2000,https://seller/1.jpg',
          '2,Volkswagen,Polo,1990,2000,https://seller/2.jpg',
          '3,BMW,X3,2023,2000,https://api.9annas.tn/3.jpg',
        ].join('\n'),
      );

      const rows = service.parseFile(file, 'tn_9annas');

      expect(rows.map((r) => r.sourceId)).toEqual(['tn-9annas-2', 'tn-9annas-3']);
    });
  });
});
