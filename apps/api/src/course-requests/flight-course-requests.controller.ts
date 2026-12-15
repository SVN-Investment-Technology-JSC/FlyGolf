import { Body, Controller, HttpCode, HttpStatus, Param, Post, Req } from '@nestjs/common';
import { ApiError } from '../common/api-error';
import { AuthedRequest, Roles } from '../auth/auth.guard';
import { CourseRequestsService } from './course-requests.service';
import { SendCourseRequestInput } from './dto/course-requests.dto';

@Controller('v1/flights/:flightId/course-request')
@Roles('golfer', 'partner')
export class FlightCourseRequestsController {
  constructor(private readonly courseRequests: CourseRequestsService) {}

  @Post()
  @HttpCode(HttpStatus.CREATED)
  sendCourseRequest(
    @Req() req: AuthedRequest,
    @Param('flightId') flightId: string,
    @Body() body: SendCourseRequestInput,
  ) {
    if (!req.auth) throw ApiError.unauthenticated();
    return this.courseRequests.sendCourseRequest(flightId, req.auth.userId, body);
  }

  @Post('accept-proposal')
  @HttpCode(HttpStatus.OK)
  acceptProposal(@Req() req: AuthedRequest, @Param('flightId') flightId: string) {
    if (!req.auth) throw ApiError.unauthenticated();
    return this.courseRequests.acceptProposal(flightId, req.auth.userId);
  }

  @Post('decline-proposal')
  @HttpCode(HttpStatus.OK)
  declineProposal(@Req() req: AuthedRequest, @Param('flightId') flightId: string) {
    if (!req.auth) throw ApiError.unauthenticated();
    return this.courseRequests.declineProposal(flightId, req.auth.userId);
  }
}
