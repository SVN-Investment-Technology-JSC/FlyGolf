import { Injectable, Logger } from '@nestjs/common';

export interface OtpSender {
  send(phone: string, code: string): Promise<void>;
}
export const OTP_SENDER = Symbol('OTP_SENDER');

// Chưa chọn nhà cung cấp SMS (PO-3, hạn 09/12). Tạm ghi nhật ký ở dev và test; khi có nhà cung cấp
// thì thêm lớp mới implement OtpSender và đổi provider trong AuthModule. Không ghi mã ở production.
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
