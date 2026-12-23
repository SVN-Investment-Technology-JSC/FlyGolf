import { Body, Controller, Delete, Get, HttpCode, HttpStatus, Param, Post, Query, Req } from '@nestjs/common';
import { ApiError } from '../common/api-error';
import { AuthedRequest, Roles } from '../auth/auth.guard';
import type { BlockUserInput, CreateReportInput, HandleReportInput } from './dto/moderation.dto';
import { ModerationService } from './moderation.service';

@Controller('v1')
export class ModerationController {
  constructor(private readonly moderation: ModerationService) {}

  @Get('me/blocks')
  listBlocks(
    @Query() query: { page?: string; pageSize?: string },
    @Req() req: AuthedRequest,
  ) {
    if (!req.auth) throw ApiError.unauthenticated();
    return this.moderation.listBlocks(req.auth.userId, query);
  }

  @Post('me/blocks')
  @HttpCode(HttpStatus.OK)
  blockUser(@Body() body: BlockUserInput | undefined, @Req() req: AuthedRequest) {
    if (!req.auth) throw ApiError.unauthenticated();
    return this.moderation.blockUser(req.auth.userId, body ?? {});
  }

  @Delete('me/blocks/:userId')
  @HttpCode(HttpStatus.NO_CONTENT)
  async unblockUser(@Param('userId') userId: string, @Req() req: AuthedRequest) {
    if (!req.auth) throw ApiError.unauthenticated();
    await this.moderation.unblockUser(req.auth.userId, userId);
  }

  @Post('reports')
  @HttpCode(HttpStatus.CREATED)
  createReport(@Body() body: CreateReportInput | undefined, @Req() req: AuthedRequest) {
    if (!req.auth) throw ApiError.unauthenticated();
    return this.moderation.createReport(req.auth.userId, body ?? {});
  }

  @Get('admin/reports')
  @Roles('admin_manager', 'admin_operator')
  listAdminReports(
    @Query() query: { status?: string; targetType?: string; page?: string; pageSize?: string },
  ) {
    return this.moderation.listAdminReports(query);
  }

  @Post('admin/reports/:reportId/handle')
  @Roles('admin_manager', 'admin_operator')
  @HttpCode(HttpStatus.OK)
  handleReport(
    @Param('reportId') reportId: string,
    @Body() body: HandleReportInput | undefined,
    @Req() req: AuthedRequest,
  ) {
    if (!req.auth) throw ApiError.unauthenticated();
    return this.moderation.handleReport(req.auth.userId, reportId, body ?? {});
  }
}
