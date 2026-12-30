import { Module } from '@nestjs/common';
import { NotificationsModule } from '../notifications/notifications.module';
import { CoursePermissionGuard } from './course-permission.guard';
import { CoursesController } from './courses.controller';
import { CoursesService } from './courses.service';
import { PartnerCoursesController } from './partner-courses.controller';

@Module({
  imports: [NotificationsModule],
  controllers: [CoursesController, PartnerCoursesController],
  providers: [CoursesService, CoursePermissionGuard],
  exports: [CoursesService, CoursePermissionGuard],
})
export class CoursesModule {}
