import { Body, Controller, Get, HttpCode, HttpStatus, Param, Post, Query, Req } from '@nestjs/common';
import { ApiError } from '../common/api-error';
import { AuthedRequest, Roles } from '../auth/auth.guard';
import { CourseRequestsService } from './course-requests.service';
import { AdminExternalConfirmInput } from './dto/course-requests.dto';

@Controller('v1/admin/course-requests')
@Roles('admin_manager', 'admin_operator')
export class AdminCourseRequestsController {
  constructor(private readonly courseRequests: CourseRequestsService) {}

  @Get()
  listAdminRequests(
    @Query() query: { status?: string; hasPartner?: string; page?: string; pageSize?: string },
  ) {
    return this.courseRequests.listAdminRequests(query);
  }

  @Post(':requestId/external-confirm')
  @HttpCode(HttpStatus.OK)
  externalConfirm(
    @Req() req: AuthedRequest,
    @Param('requestId') requestId: string,
    @Body() body: AdminExternalConfirmInput,
  ) {
    if (!req.auth) throw ApiError.unauthenticated();
    return this.courseRequests.adminExternalConfirm(req.auth.userId, requestId, body);
  }
}
