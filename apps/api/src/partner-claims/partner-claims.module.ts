import { Module } from '@nestjs/common';
import { AdminPartnerClaimsController } from './admin-partner-claims.controller';
import { PartnerClaimsController } from './partner-claims.controller';
import { PartnerClaimsService } from './partner-claims.service';

@Module({
  controllers: [PartnerClaimsController, AdminPartnerClaimsController],
  providers: [PartnerClaimsService],
  exports: [PartnerClaimsService],
})
export class PartnerClaimsModule {}
