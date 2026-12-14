import { Controller, Get, ServiceUnavailableException } from '@nestjs/common';
import { Public } from './auth/auth.guard';
import { DbService } from './database/db.service';

@Public()
@Controller('health')
export class HealthController {
  constructor(private readonly db: DbService) {}

  // Liveness: process is alive, no DB dependency.
  @Get()
  live() {
    return { status: 'ok' };
  }

  // Readiness: check the DB connection.
  @Get('ready')
  async ready() {
    if (!(await this.db.ping())) throw new ServiceUnavailableException({ status: 'db_unavailable' });
    return { status: 'ok' };
  }
}
