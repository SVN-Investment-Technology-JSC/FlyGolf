import { Controller, Get, Param, Query } from '@nestjs/common';
import { CoursesService } from './courses.service';

@Controller('v1')
export class CoursesController {
  constructor(private readonly courses: CoursesService) {}

  @Get('areas')
  listAreas(@Query('all') all?: string) {
    return this.courses.listAreas(all === 'true');
  }

  @Get('courses')
  listCourses(
    @Query() query: { q?: string; areaId?: string; page?: string; pageSize?: string },
  ) {
    return this.courses.listCourses(query);
  }

  @Get('courses/:courseId')
  getCourse(@Param('courseId') courseId: string) {
    return this.courses.getCourse(courseId);
  }
}
