import { Module } from '@nestjs/common';
import { FlightsModule } from '../flights/flights.module';
import { AdminCourseRequestsController } from './admin-course-requests.controller';
import { CourseRequestsService } from './course-requests.service';
import { FlightCourseRequestsController } from './flight-course-requests.controller';
import { PartnerCourseRequestsController } from './partner-course-requests.controller';

@Module({
  imports: [FlightsModule],
  controllers: [
    FlightCourseRequestsController,
    PartnerCourseRequestsController,
    AdminCourseRequestsController,
  ],
  providers: [CourseRequestsService],
  exports: [CourseRequestsService],
})
export class CourseRequestsModule {}
