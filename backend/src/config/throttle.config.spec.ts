import { Controller, Get, INestApplication } from '@nestjs/common';
import { APP_GUARD } from '@nestjs/core';
import { Test } from '@nestjs/testing';
import { ThrottlerGuard, ThrottlerModule } from '@nestjs/throttler';
import { getRepositoryToken } from '@nestjs/typeorm';
import request = require('supertest');
import { THROTTLERS } from './throttle.config';
import { ChatController } from '../modules/chat/chat.controller';
import { ChatService } from '../modules/chat/chat.service';
import { AiService } from '../modules/chat/ai.service';
import { Market } from '../entities/market.entity';
import { Vehicle } from '../entities/vehicle.entity';

@Controller('api/ping')
class PingController {
  @Get()
  ping() {
    return 'ok';
  }
}

describe('rate limits', () => {
  let app: INestApplication;

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({
      imports: [ThrottlerModule.forRoot(THROTTLERS)],
      controllers: [PingController, ChatController],
      providers: [
        { provide: APP_GUARD, useClass: ThrottlerGuard },
        { provide: ChatService, useValue: { getHistory: async () => ({ messages: [] }) } },
        { provide: AiService, useValue: {} },
        { provide: getRepositoryToken(Market), useValue: {} },
        { provide: getRepositoryToken(Vehicle), useValue: {} },
      ],
    }).compile();
    app = moduleRef.createNestApplication();
    // One listening server: supertest's port-per-request is flaky on macOS
    await app.listen(0, '127.0.0.1');
  });

  afterAll(() => app.close());

  async function statuses(path: string, times: number): Promise<number[]> {
    const result: number[] = [];
    for (let i = 0; i < times; i++) {
      result.push((await request(app.getHttpServer()).get(path)).status);
    }
    return result;
  }

  it('allows 120 requests a minute outside the chat', async () => {
    const result = await statuses('/api/ping', 121);

    expect(result.slice(0, 120)).toEqual(Array(120).fill(200));
    expect(result[120]).toBe(429);
  });

  it('limits the chat to 10 requests a minute', async () => {
    const result = await statuses('/api/chat/abc/history', 11);

    expect(result.slice(0, 10)).toEqual(Array(10).fill(200));
    expect(result[10]).toBe(429);
  });
});
