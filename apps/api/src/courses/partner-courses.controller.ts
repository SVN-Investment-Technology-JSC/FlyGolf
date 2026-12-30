import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  Param,
  Patch,
  Post,
  Put,
  Req,
  UseGuards,
} from '@nestjs/common';
import { ApiError } from '../common/api-error';
import { AuthedRequest, Roles } from '../auth/auth.guard';
import { CoursePermissionGuard } from './course-permission.guard';
import { CoursesService } from './courses.service';

@Roles('partner')
@Controller('v1/partner/courses')
export class PartnerCoursesController {
  constructor(private readonly courses: CoursesService) {}

  @Get()
  listMyCourses(@Req() req: AuthedRequest) {
    if (!req.auth) throw ApiError.unauthenticated();
    return this.courses.listPartnerCourses(req.auth.userId);
  }

  @UseGuards(CoursePermissionGuard)
  @Patch(':courseId')
  updateContact(
    @Param('courseId') courseId: string,
    @Body() body: Record<string, unknown> | undefined,
    @Req() req: AuthedRequest,
  ) {
    return this.courses.updateContact(courseId, req.auth!.userId, body ?? {});
  }

  @UseGuards(CoursePermissionGuard)
  @Put(':courseId/time-windows')
  replaceTimeWindows(
    @Param('courseId') courseId: string,
    @Body() body: Record<string, unknown> | undefined,
    @Req() req: AuthedRequest,
  ) {
    return this.courses.replaceTimeWindows(courseId, req.auth!.userId, body ?? {});
  }

  @UseGuards(CoursePermissionGuard)
  @Patch(':courseId/status')
  updateStatus(
    @Param('courseId') courseId: string,
    @Body() body: Record<string, unknown> | undefined,
    @Req() req: AuthedRequest,
  ) {
    return this.courses.updateOperatingStatus(courseId, req.auth!.userId, body ?? {});
  }

  @UseGuards(CoursePermissionGuard)
  @Post(':courseId/notices')
  createNotice(
    @Param('courseId') courseId: string,
    @Body() body: Record<string, unknown> | undefined,
    @Req() req: AuthedRequest,
  ) {
    return this.courses.createNotice(courseId, req.auth!.userId, body ?? {});
  }

  @UseGuards(CoursePermissionGuard)
  @Delete(':courseId/notices/:noticeId')
  @HttpCode(204)
  async deleteNotice(
    @Param('courseId') courseId: string,
    @Param('noticeId') noticeId: string,
    @Req() req: AuthedRequest,
  ) {
    await this.courses.deleteNotice(courseId, noticeId, req.auth!.userId);
  }

  @UseGuards(CoursePermissionGuard)
  @Get(':courseId/notices/:noticeId/affected-flights')
  listAffectedFlights(
    @Param('courseId') courseId: string,
    @Param('noticeId') noticeId: string,
  ) {
    return this.courses.listAffectedFlightsForNotice(courseId, noticeId);
  }

  @UseGuards(CoursePermissionGuard)
  @Post(':courseId/notices/:noticeId/propose-reschedule')
  @HttpCode(200)
  proposeMaintenanceReschedule(
    @Param('courseId') courseId: string,
    @Param('noticeId') noticeId: string,
    @Body() body: Record<string, unknown> | undefined,
    @Req() req: AuthedRequest,
  ) {
    return this.courses.proposeMaintenanceReschedule(courseId, noticeId, req.auth!.userId, body ?? {});
  }

  @UseGuards(CoursePermissionGuard)
  @Put(':courseId/audience-configs/:audience')
  upsertAudienceConfig(
    @Param('courseId') courseId: string,
    @Param('audience') audience: string,
    @Body() body: Record<string, unknown> | undefined,
    @Req() req: AuthedRequest,
  ) {
    return this.courses.upsertAudienceConfig(courseId, audience, req.auth!.userId, body ?? {});
  }
}
