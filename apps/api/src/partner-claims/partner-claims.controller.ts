import { Body, Controller, Get, HttpCode, HttpStatus, Post, Query, Req } from '@nestjs/common';
import { ApiError } from '../common/api-error';
import { AuthedRequest, Roles } from '../auth/auth.guard';
import { CreatePartnerClaimInput } from './dto/partner-claims.dto';
import { PartnerClaimsService } from './partner-claims.service';

@Controller('v1/partner-claims')
@Roles('golfer', 'partner')
export class PartnerClaimsController {
  constructor(private readonly claims: PartnerClaimsService) {}

  @Post()
  @HttpCode(HttpStatus.CREATED)
  createClaim(@Req() req: AuthedRequest, @Body() body: CreatePartnerClaimInput) {
    if (!req.auth) throw ApiError.unauthenticated();
    return this.claims.createClaim(req.auth.userId, body);
  }

  @Get('mine')
  listMyClaims(
    @Req() req: AuthedRequest,
    @Query() query: { page?: string; pageSize?: string },
  ) {
    if (!req.auth) throw ApiError.unauthenticated();
    return this.claims.listMyClaims(req.auth.userId, query);
  }
}
