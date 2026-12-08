import { Module } from '@nestjs/common';
import { APP_GUARD } from '@nestjs/core';
import { AUTH_CONFIG, loadAuthConfig } from './auth.config';
import { AuthController } from './auth.controller';
import { AuthGuard } from './auth.guard';
import { AuthService } from './auth.service';
import { LogOtpSender, OTP_SENDER } from './otp-sender';

@Module({
  controllers: [AuthController],
  providers: [
    AuthService,
    { provide: AUTH_CONFIG, useFactory: () => loadAuthConfig() },
    { provide: OTP_SENDER, useClass: LogOtpSender },
    // Tạm tắt AuthGuard toàn cục để dev/test không cần gửi token. Bật lại khi xong:
    // { provide: APP_GUARD, useClass: AuthGuard },
  ],
  exports: [AuthService],
})
export class AuthModule {}
