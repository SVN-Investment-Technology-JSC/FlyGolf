import { Module } from '@nestjs/common';
import { APP_GUARD } from '@nestjs/core';
import { DbService } from '../db.service';
import { AUTH_CONFIG, loadAuthConfig } from './auth.config';
import { AuthController } from './auth.controller';
import { AuthGuard } from './auth.guard';
import { AuthService } from './auth.service';
import { LogOtpSender, OTP_SENDER } from './otp-sender';

@Module({
  controllers: [AuthController],
  providers: [
    DbService,
    AuthService,
    { provide: AUTH_CONFIG, useFactory: () => loadAuthConfig() },
    { provide: OTP_SENDER, useClass: LogOtpSender },
    { provide: APP_GUARD, useClass: AuthGuard },
  ],
  exports: [AuthService],
})
export class AuthModule {}
