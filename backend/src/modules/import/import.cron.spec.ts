import { mkdtempSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from 'fs';
import { tmpdir } from 'os';
import * as path from 'path';
import { Logger } from '@nestjs/common';
import { ImportCron } from './import.cron';
import { ImportService } from './import.service';

describe('ImportCron', () => {
  const importMarket = jest.fn();
  const hasCars = jest.fn();
  const cron = new ImportCron({ importMarket, hasCars } as unknown as ImportService);
  const env = process.env.NODE_ENV;
  let dataDir: string;

  beforeEach(() => {
    Logger.overrideLogger(false);
    const root = mkdtempSync(path.join(tmpdir(), 'caradvisor-'));
    dataDir = path.join(root, 'data');
    mkdirSync(dataDir);
    jest.spyOn(process, 'cwd').mockReturnValue(path.join(root, 'backend'));
    importMarket.mockReset();
    hasCars.mockReset();
  });

  afterEach(() => {
    process.env.NODE_ENV = env;
    jest.restoreAllMocks();
  });

  const answer = (body: string, status = 200) =>
    jest.spyOn(global, 'fetch').mockImplementation(async () => new Response(body, { status }));

  it('replaces the car lists with the downloaded ones', async () => {
    writeFileSync(path.join(dataDir, 'de_cars.csv'), 'old');
    answer('new');

    await cron.handleWeeklyImport();

    expect(readFileSync(path.join(dataDir, 'de_cars.csv'), 'utf8')).toBe('new');
    expect(readdirSync(dataDir)).toHaveLength(4);
    expect(importMarket.mock.calls).toEqual([['tn'], ['de']]);
  });

  it.each([
    ['the server fails', 'oops', 500],
    ['the file is empty', '', 200],
  ])('keeps the old list when %s', async (_, body, status) => {
    writeFileSync(path.join(dataDir, 'de_cars.csv'), 'old');
    answer(body, status);

    await cron.handleWeeklyImport();

    expect(readFileSync(path.join(dataDir, 'de_cars.csv'), 'utf8')).toBe('old');
  });

  it.each([
    ['fills an empty production server', 'production', false, 1],
    ['leaves a filled server alone', 'production', true, 0],
    ["never overwrites a developer's files", 'development', false, 0],
  ])('%s on start', async (_, nodeEnv, filled, times) => {
    process.env.NODE_ENV = nodeEnv;
    hasCars.mockResolvedValue(filled);
    const load = jest.spyOn(cron, 'handleWeeklyImport').mockResolvedValue();

    await cron.onApplicationBootstrap();

    expect(load).toHaveBeenCalledTimes(times);
  });
});
