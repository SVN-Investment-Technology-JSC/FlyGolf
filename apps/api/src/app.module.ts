import { Module } from '@nestjs/common';
import { DatabaseModule } from './database/database.module';
import { AuthModule } from './auth/auth.module';
import { CoursesModule } from './courses/courses.module';
import { FlightsModule } from './flights/flights.module';
import { PartnerClaimsModule } from './partner-claims/partner-claims.module';
import { CourseRequestsModule } from './course-requests/course-requests.module';
import { NotificationsModule } from './notifications/notifications.module';
import { ModerationModule } from './moderation/moderation.module';
import { AdminModule } from './admin/admin.module';
import { HealthController } from './health.controller';
import { DevLoginController } from './auth/dev-login.controller';

@Module({
  imports: [
    DatabaseModule,
    AuthModule,
    CoursesModule,
    FlightsModule,
    PartnerClaimsModule,
    CourseRequestsModule,
    NotificationsModule,
    ModerationModule,
    AdminModule,
  ],
  controllers: [HealthController, DevLoginController],
})
export class AppModule {}
