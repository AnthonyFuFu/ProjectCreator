import { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { HealthController } from './health.controller.js';
import { HealthModule } from './health.module.js';
import { HealthService } from './health.service.js';

describe('HealthController', () => {
  it('returns UP from the injected HealthService', async () => {
    const moduleRef = await Test.createTestingModule({
      controllers: [HealthController],
      providers: [HealthService],
    }).compile();

    expect(moduleRef.get(HealthController).health()).toEqual({ status: 'UP' });
  });
});

describe('GET /api/health (HTTP)', () => {
  let app: INestApplication;

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({ imports: [HealthModule] }).compile();
    app = moduleRef.createNestApplication();
    await app.init();
  });

  afterAll(async () => {
    await app.close();
  });

  it('responds 200 with {"status":"UP"}', async () => {
    await request(app.getHttpServer()).get('/api/health').expect(200).expect({ status: 'UP' });
  });
});
