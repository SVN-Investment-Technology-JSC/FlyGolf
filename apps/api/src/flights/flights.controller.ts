import { Body, Controller, Delete, Get, Headers, HttpCode, Param, Patch, Post, Query, Req } from '@nestjs/common';
import { ApiError } from '../common/api-error';
import type { AuthedRequest } from '../auth/auth.guard';
import { FlightsService } from './flights.service';

@Controller('v1')
export class FlightsController {
  constructor(private readonly flights: FlightsService) {}

  @Get('flight-purposes')
  listFlightPurposes() {
    return this.flights.listFlightPurposes();
  }

  @Get('settings/flight-rules')
  getFlightRules() {
    return this.flights.getFlightRules();
  }

  @Get('flights')
  listFlights(
    @Query() query: { date?: string; courseId?: string; hasOpenSlots?: string; page?: string; pageSize?: string },
    @Req() req: AuthedRequest,
  ) {
    if (!req.auth) throw ApiError.unauthenticated();
    return this.flights.listFlights(req.auth.userId, query);
  }

  @Post('flights')
  createFlight(
    @Body() body: Record<string, unknown> | undefined,
    @Headers('idempotency-key') idempotencyKey: string | undefined,
    @Req() req: AuthedRequest,
  ) {
    if (!req.auth) throw ApiError.unauthenticated();
    return this.flights.createFlight(req.auth.userId, body ?? {}, idempotencyKey);
  }

  @Get('flights/:flightId')
  getFlight(@Param('flightId') flightId: string, @Req() req: AuthedRequest) {
    if (!req.auth) throw ApiError.unauthenticated();
    return this.flights.getFlight(flightId, req.auth.userId);
  }

  @Patch('flights/:flightId')
  updateFlight(
    @Param('flightId') flightId: string,
    @Body() body: Record<string, unknown> | undefined,
    @Req() req: AuthedRequest,
  ) {
    if (!req.auth) throw ApiError.unauthenticated();
    return this.flights.updateFlight(flightId, req.auth.userId, body ?? {});
  }

  @Post('flights/:flightId/close-recruitment')
  @HttpCode(200)
  closeRecruitment(@Param('flightId') flightId: string, @Req() req: AuthedRequest) {
    if (!req.auth) throw ApiError.unauthenticated();
    return this.flights.closeRecruitment(flightId, req.auth.userId);
  }

  @Post('flights/:flightId/reopen-recruitment')
  @HttpCode(200)
  reopenRecruitment(@Param('flightId') flightId: string, @Req() req: AuthedRequest) {
    if (!req.auth) throw ApiError.unauthenticated();
    return this.flights.reopenRecruitment(flightId, req.auth.userId);
  }

  @Post('flights/:flightId/cancel')
  @HttpCode(200)
  cancelFlight(
    @Param('flightId') flightId: string,
    @Body() body: Record<string, unknown> | undefined,
    @Req() req: AuthedRequest,
  ) {
    if (!req.auth) throw ApiError.unauthenticated();
    return this.flights.cancelFlight(flightId, req.auth.userId, body ?? {});
  }

  @Post('flights/:flightId/join-requests')
  requestJoin(
    @Param('flightId') flightId: string,
    @Body() body: Record<string, unknown> | undefined,
    @Req() req: AuthedRequest,
  ) {
    if (!req.auth) throw ApiError.unauthenticated();
    return this.flights.requestJoin(flightId, req.auth.userId, body ?? {});
  }

  @Delete('flights/:flightId/join-requests/mine')
  cancelJoinRequest(@Param('flightId') flightId: string, @Req() req: AuthedRequest) {
    if (!req.auth) throw ApiError.unauthenticated();
    return this.flights.cancelJoinRequest(flightId, req.auth.userId);
  }

  @Post('flights/:flightId/members/:memberId/accept')
  @HttpCode(200)
  acceptMember(
    @Param('flightId') flightId: string,
    @Param('memberId') memberId: string,
    @Req() req: AuthedRequest,
  ) {
    if (!req.auth) throw ApiError.unauthenticated();
    return this.flights.acceptMember(flightId, memberId, req.auth.userId);
  }

  @Post('flights/:flightId/members/:memberId/decline')
  @HttpCode(200)
  declineMember(
    @Param('flightId') flightId: string,
    @Param('memberId') memberId: string,
    @Req() req: AuthedRequest,
  ) {
    if (!req.auth) throw ApiError.unauthenticated();
    return this.flights.declineMember(flightId, memberId, req.auth.userId);
  }

  @Post('flights/:flightId/withdraw')
  @HttpCode(200)
  withdrawFromFlight(
    @Param('flightId') flightId: string,
    @Body() body: Record<string, unknown> | undefined,
    @Req() req: AuthedRequest,
  ) {
    if (!req.auth) throw ApiError.unauthenticated();
    return this.flights.withdrawFromFlight(flightId, req.auth.userId, body ?? {});
  }

  @Post('flights/:flightId/attendance')
  @HttpCode(200)
  recordAttendance(
    @Param('flightId') flightId: string,
    @Body() body: Record<string, unknown> | undefined,
    @Req() req: AuthedRequest,
  ) {
    if (!req.auth) throw ApiError.unauthenticated();
    return this.flights.recordAttendance(flightId, req.auth.userId, body ?? {});
  }

  @Post('flights/:flightId/reconfirm')
  @HttpCode(200)
  reconfirmSchedule(@Param('flightId') flightId: string, @Req() req: AuthedRequest) {
    if (!req.auth) throw ApiError.unauthenticated();
    return this.flights.reconfirmSchedule(flightId, req.auth.userId);
  }

  @Get('me/trips')
  listMyTrips(
    @Query() query: { tab?: string; page?: string; pageSize?: string },
    @Req() req: AuthedRequest,
  ) {
    if (!req.auth) throw ApiError.unauthenticated();
    return this.flights.listMyTrips(req.auth.userId, query);
  }
}
