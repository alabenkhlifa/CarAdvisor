import * as path from 'path';
import { ConfigService } from '@nestjs/config';
import { TypeOrmModuleOptions } from '@nestjs/typeorm';
import { Brand } from '../entities/brand.entity';
import { Model } from '../entities/model.entity';
import { Market } from '../entities/market.entity';
import { Vehicle } from '../entities/vehicle.entity';
import { ChatSession } from '../entities/chat-session.entity';
import { ImportLog } from '../entities/import-log.entity';

export function getDatabaseConfig(
  configService: ConfigService,
): TypeOrmModuleOptions {
  const isProduction = configService.get<string>('NODE_ENV') === 'production';
  return {
    type: 'postgres',
    host: configService.get<string>('POSTGRES_HOST', 'localhost'),
    port: configService.get<number>('POSTGRES_PORT', 5432),
    username: configService.get<string>('POSTGRES_USER', 'caradvisor'),
    password: configService.get<string>('POSTGRES_PASSWORD', 'caradvisor_dev'),
    database: configService.get<string>('POSTGRES_DB', 'caradvisor'),
    entities: [Brand, Model, Market, Vehicle, ChatSession, ImportLog],
    autoLoadEntities: true,
    // Development follows the entities; production only changes through migrations
    synchronize: !isProduction,
    migrations: [path.join(__dirname, '..', 'migrations', '*.js')],
    migrationsRun: isProduction,
    extra: {
      max: configService.get<number>('DB_POOL_MAX', 10),
      idleTimeoutMillis: 30000,
      connectionTimeoutMillis: 5000,
    },
  };
}
