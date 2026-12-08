import { Module } from '@nestjs/common';
import { DatabaseModule } from './database/database.module';
import { AuthModule } from './auth/auth.module';
import { CoursesModule } from './courses/courses.module';
import { HealthController } from './health.controller';
import { DevLoginController } from './auth/dev-login.controller';

@Module({
  imports: [DatabaseModule, AuthModule, CoursesModule],
  controllers: [HealthController, DevLoginController],
})
export class AppModule {}
