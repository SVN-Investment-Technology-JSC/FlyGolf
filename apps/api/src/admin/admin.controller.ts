import { Body, Controller, Get, HttpCode, HttpStatus, Param, Patch, Post, Query, Req } from '@nestjs/common';
import { ApiError } from '../common/api-error';
import { AuthedRequest, Roles } from '../auth/auth.guard';
import { AdminService } from './admin.service';

@Controller('v1/admin')
export class AdminController {
  constructor(private readonly admin: AdminService) {}

  @Get('courses')
  @Roles('admin_manager', 'admin_operator')
  listCourses(
    @Query() query: { q?: string; status?: string; hasPartner?: string; areaId?: string; page?: string; pageSize?: string },
  ) {
    return this.admin.listCourses(query);
  }

  @Get('courses/:courseId')
  @Roles('admin_manager', 'admin_operator')
  getCourse(@Param('courseId') courseId: string) {
    return this.admin.getCourse(courseId);
  }

  @Patch('courses/:courseId')
  @Roles('admin_manager')
  updateCourse(
    @Param('courseId') courseId: string,
    @Body() body: Record<string, unknown> | undefined,
    @Req() req: AuthedRequest,
  ) {
    if (!req.auth) throw ApiError.unauthenticated();
    return this.admin.updateCourse(req.auth.userId, courseId, body ?? {});
  }

  @Get('audit-logs')
  @Roles('admin_manager', 'admin_operator')
  listAuditLogs(
    @Query() query: {
      targetType?: string;
      targetId?: string;
      actorId?: string;
      action?: string;
      from?: string;
      to?: string;
      page?: string;
      pageSize?: string;
    },
  ) {
    return this.admin.listAuditLogs(query);
  }

  @Get('deletion-requests')
  @Roles('admin_manager')
  listDeletionRequests(@Query() query: { status?: string; page?: string; pageSize?: string }) {
    return this.admin.listDeletionRequests(query);
  }

  @Post('deletion-requests/:id/handle')
  @Roles('admin_manager')
  @HttpCode(HttpStatus.OK)
  handleDeletionRequest(
    @Param('id') id: string,
    @Body() body: { result?: unknown; note?: unknown } | undefined,
    @Req() req: AuthedRequest,
  ) {
    if (!req.auth) throw ApiError.unauthenticated();
    return this.admin.handleDeletionRequest(req.auth.userId, id, body ?? {});
  }
}
