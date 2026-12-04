import { Controller, Get } from '@nestjs/common';
import { HealthService, type HealthStatus } from './health.service.js';

/**
 * Minimal health endpoint consumed by the frontend starter page
 * (see docs/architecture.md for the API contract).
 */
@Controller('api/health')
export class HealthController {
  constructor(private readonly healthService: HealthService) {}

  @Get()
  health(): HealthStatus {
    return this.healthService.check();
  }
}
