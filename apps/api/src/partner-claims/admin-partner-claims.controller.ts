import { Body, Controller, Get, HttpCode, HttpStatus, Param, Post, Query, Req } from '@nestjs/common';
import { ApiError } from '../common/api-error';
import { AuthedRequest, Roles } from '../auth/auth.guard';
import { RejectPartnerClaimInput, VerifyPartnerClaimInput } from './dto/partner-claims.dto';
import { PartnerClaimsService } from './partner-claims.service';

@Controller('v1/admin/partner-claims')
@Roles('admin_manager', 'admin_operator')
export class AdminPartnerClaimsController {
  constructor(private readonly claims: PartnerClaimsService) {}

  @Get()
  listClaims(
    @Query() query: { status?: string; q?: string; page?: string; pageSize?: string },
  ) {
    return this.claims.listAdminClaims(query);
  }

  @Get(':claimId')
  getClaim(@Param('claimId') claimId: string) {
    return this.claims.getAdminClaim(claimId);
  }

  @Post(':claimId/verify')
  @HttpCode(HttpStatus.OK)
  verifyClaim(
    @Req() req: AuthedRequest,
    @Param('claimId') claimId: string,
    @Body() body: VerifyPartnerClaimInput,
  ) {
    if (!req.auth) throw ApiError.unauthenticated();
    return this.claims.verifyClaim(req.auth.userId, claimId, body);
  }

  @Post(':claimId/reject')
  @HttpCode(HttpStatus.OK)
  rejectClaim(
    @Req() req: AuthedRequest,
    @Param('claimId') claimId: string,
    @Body() body: RejectPartnerClaimInput,
  ) {
    if (!req.auth) throw ApiError.unauthenticated();
    return this.claims.rejectClaim(req.auth.userId, claimId, body);
  }
}
