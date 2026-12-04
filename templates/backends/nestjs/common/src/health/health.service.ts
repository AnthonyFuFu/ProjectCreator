import { Injectable } from '@nestjs/common';

export interface HealthStatus {
  status: string;
}

@Injectable()
export class HealthService {
  check(): HealthStatus {
    return { status: 'UP' };
  }
}
