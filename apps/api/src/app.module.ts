import { Module } from '@nestjs/common';
import { DatabaseModule } from './database/database.module';
import { AuthModule } from './auth/auth.module';
import { CoursesModule } from './courses/courses.module';
import { FlightsModule } from './flights/flights.module';
import { HealthController } from './health.controller';
import { DevLoginController } from './auth/dev-login.controller';

@Module({
  imports: [DatabaseModule, AuthModule, CoursesModule, FlightsModule],
  controllers: [HealthController, DevLoginController],
})
export class AppModule {}
