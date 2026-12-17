import { Body, Controller, Delete, Get, HttpCode, HttpStatus, Param, Post, Query, Req } from '@nestjs/common';
import { ApiError } from '../common/api-error';
import { AuthedRequest } from '../auth/auth.guard';
import { NotificationsService } from './notifications.service';

@Controller('v1')
export class NotificationsController {
  constructor(private readonly notifications: NotificationsService) {}

  @Post('me/devices')
  @HttpCode(HttpStatus.NO_CONTENT)
  async registerDevice(
    @Req() req: AuthedRequest,
    @Body() body: { pushToken?: unknown; platform?: unknown },
  ) {
    if (!req.auth) throw ApiError.unauthenticated();
    await this.notifications.registerDevice(req.auth.userId, body);
  }

  @Delete('me/devices/:pushToken')
  @HttpCode(HttpStatus.NO_CONTENT)
  async revokeDevice(@Req() req: AuthedRequest, @Param('pushToken') pushToken: string) {
    if (!req.auth) throw ApiError.unauthenticated();
    await this.notifications.revokeDevice(req.auth.userId, pushToken);
  }

  @Get('notifications')
  listNotifications(
    @Req() req: AuthedRequest,
    @Query() query: { page?: string; pageSize?: string },
  ) {
    if (!req.auth) throw ApiError.unauthenticated();
    return this.notifications.listNotifications(req.auth.userId, query);
  }

  @Post('notifications/:notificationId/read')
  @HttpCode(HttpStatus.OK)
  markRead(@Req() req: AuthedRequest, @Param('notificationId') notificationId: string) {
    if (!req.auth) throw ApiError.unauthenticated();
    return this.notifications.markRead(req.auth.userId, notificationId);
  }

  @Post('notifications/read-all')
  @HttpCode(HttpStatus.OK)
  markAllRead(@Req() req: AuthedRequest) {
    if (!req.auth) throw ApiError.unauthenticated();
    return this.notifications.markAllRead(req.auth.userId);
  }
}
