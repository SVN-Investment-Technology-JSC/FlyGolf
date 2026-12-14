import { Injectable, Logger } from '@nestjs/common';

export interface OtpSender {
  send(phone: string, code: string): Promise<void>;
}
export const OTP_SENDER = Symbol('OTP_SENDER');

// SMS provider not chosen yet (PO-3, due 09/12). For now, log in dev and test; once a provider is chosen,
// add a new class implementing OtpSender and swap the provider in AuthModule. Never log the code in production.
@Injectable()
export class LogOtpSender implements OtpSender {
  private readonly log = new Logger('OtpSender');

  async send(phone: string, code: string): Promise<void> {
    if (process.env.NODE_ENV === 'production') {
      this.log.warn(`Chưa cấu hình nhà cung cấp SMS: không gửi được OTP tới ${phone.slice(0, 5)}***`);
      return;
    }
    this.log.log(`OTP cho ${phone}: ${code}`);
  }
}
