import { Module } from '@nestjs/common';
import { DbService } from './db.service';
import { AuthModule } from './auth/auth.module';
import { HealthController } from './health.controller';
import { DevLoginController } from './auth/dev-login.controller';

@Module({
  imports: [AuthModule],
  controllers: [HealthController, DevLoginController],
  providers: [DbService],
})
export class AppModule {}
