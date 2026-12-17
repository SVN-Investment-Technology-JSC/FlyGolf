import { Body, Controller, Get, HttpCode, HttpStatus, Param, Post, Query, Req } from '@nestjs/common';
import { ApiError } from '../common/api-error';
import { AuthedRequest, Roles } from '../auth/auth.guard';
import { CourseRequestsService } from './course-requests.service';
import {
  ProposeCourseTimeInput,
  RejectCourseRequestInput,
  RevokeCourseRequestInput,
} from './dto/course-requests.dto';

@Controller('v1/partner/course-requests')
@Roles('partner')
export class PartnerCourseRequestsController {
  constructor(private readonly courseRequests: CourseRequestsService) {}

  @Get()
  listPartnerRequests(
    @Req() req: AuthedRequest,
    @Query() query: { courseId?: string; status?: string; page?: string; pageSize?: string },
  ) {
    if (!req.auth) throw ApiError.unauthenticated();
    return this.courseRequests.listPartnerRequests(req.auth.userId, query);
  }

  @Post(':requestId/confirm')
  @HttpCode(HttpStatus.OK)
  confirmRequest(@Req() req: AuthedRequest, @Param('requestId') requestId: string) {
    if (!req.auth) throw ApiError.unauthenticated();
    return this.courseRequests.confirmRequest(req.auth.userId, requestId);
  }

  @Post(':requestId/reject')
  @HttpCode(HttpStatus.OK)
  rejectRequest(
    @Req() req: AuthedRequest,
    @Param('requestId') requestId: string,
    @Body() body: RejectCourseRequestInput,
  ) {
    if (!req.auth) throw ApiError.unauthenticated();
    return this.courseRequests.rejectRequest(req.auth.userId, requestId, body);
  }

  @Post(':requestId/propose-time')
  @HttpCode(HttpStatus.OK)
  proposeTime(
    @Req() req: AuthedRequest,
    @Param('requestId') requestId: string,
    @Body() body: ProposeCourseTimeInput,
  ) {
    if (!req.auth) throw ApiError.unauthenticated();
    return this.courseRequests.proposeTime(req.auth.userId, requestId, body);
  }

  @Post(':requestId/revoke')
  @HttpCode(HttpStatus.OK)
  revokeConfirmation(
    @Req() req: AuthedRequest,
    @Param('requestId') requestId: string,
    @Body() body: RevokeCourseRequestInput,
  ) {
    if (!req.auth) throw ApiError.unauthenticated();
    return this.courseRequests.revokeConfirmation(req.auth.userId, requestId, body);
  }
}
