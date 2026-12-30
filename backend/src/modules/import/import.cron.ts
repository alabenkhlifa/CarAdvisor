import { Injectable, Logger, OnApplicationBootstrap } from '@nestjs/common';
import { Cron } from '@nestjs/schedule';
import { rename, writeFile } from 'fs/promises';
import * as path from 'path';
import { ImportService } from './import.service';

const CSV_FILES = [
  {
    url: 'https://raw.githubusercontent.com/alabenkhlifa/automobile-tn-scrapper/refs/heads/main/autoscout24_de.csv',
    filename: 'de_cars.csv',
  },
  {
    url: 'https://raw.githubusercontent.com/alabenkhlifa/automobile-tn-scrapper/refs/heads/main/automobile_tn_used_cars.csv',
    filename: 'tn_used_cars.csv',
  },
  {
    url: 'https://raw.githubusercontent.com/alabenkhlifa/automobile-tn-scrapper/refs/heads/main/automobile_tn_new_cars.csv',
    filename: 'tn_new_cars.csv',
  },
  {
    url: 'https://raw.githubusercontent.com/alabenkhlifa/automobile-tn-scrapper/refs/heads/main/9annas_tn_used_cars.csv',
    filename: '9annas_tn_used_cars.csv',
  },
];

@Injectable()
export class ImportCron implements OnApplicationBootstrap {
  private readonly logger = new Logger(ImportCron.name);

  constructor(private readonly importService: ImportService) {}

  /** Fills a new server, which would otherwise stay empty until Sunday */
  async onApplicationBootstrap() {
    if (process.env.NODE_ENV !== 'production') return;
    if (await this.importService.hasCars()) return;
    // Not awaited, so that the site is up while the cars come in
    void this.handleWeeklyImport();
  }

  // Run every Sunday at 3:00 AM
  @Cron('0 3 * * 0')
  async handleWeeklyImport() {
    this.logger.log('Starting weekly CSV update and import...');

    await this.downloadCsvFiles();

    for (const market of ['tn', 'de']) {
      try {
        await this.importService.importMarket(market);
      } catch (err) {
        this.logger.error(
          `Import failed for ${market}: ${(err as Error).message}`,
        );
      }
    }

    this.logger.log('Weekly import complete.');
  }

  private async downloadCsvFiles(): Promise<void> {
    const dataDir = path.resolve(process.cwd(), '..', 'data');

    for (const file of CSV_FILES) {
      const dest = path.join(dataDir, file.filename);
      try {
        const response = await fetch(file.url, { signal: AbortSignal.timeout(60_000) });
        if (!response.ok) throw new Error(`HTTP ${response.status}`);
        const content = Buffer.from(await response.arrayBuffer());
        if (content.length === 0) throw new Error('empty file');
        // Replaced only once complete: importing a cut-off file would hide cars
        await writeFile(`${dest}.tmp`, content);
        await rename(`${dest}.tmp`, dest);
        this.logger.log(`Downloaded ${file.filename}`);
      } catch (err) {
        this.logger.error(`Failed to download ${file.filename}: ${(err as Error).message}`);
      }
    }
  }
}
