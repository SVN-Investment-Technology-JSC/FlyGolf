import { Injectable, Logger } from '@nestjs/common';

export const PUSH_SENDER = Symbol('PUSH_SENDER');
export const EMAIL_SENDER = Symbol('EMAIL_SENDER');

export interface PushMessage {
  token: string;
  platform: 'ios' | 'android';
  userId: string;
  type: string;
  payload: Record<string, unknown>;
}

export interface EmailMessage {
  to: string;
  userId: string;
  type: string;
  payload: Record<string, unknown>;
}

export interface PushSender {
  send(msg: PushMessage): Promise<void>;
}

export interface EmailSender {
  send(msg: EmailMessage): Promise<void>;
}

@Injectable()
export class LogPushSender implements PushSender {
  private readonly log = new Logger('PushSender');
  readonly sent: PushMessage[] = [];

  async send(msg: PushMessage): Promise<void> {
    if (process.env.NODE_ENV === 'test') {
      this.sent.push(msg);
      return;
    }
    this.log.log(`[push:${msg.platform}] user=${msg.userId} type=${msg.type}`);
  }
}

@Injectable()
export class LogEmailSender implements EmailSender {
  private readonly log = new Logger('EmailSender');
  readonly sent: EmailMessage[] = [];

  async send(msg: EmailMessage): Promise<void> {
    if (process.env.NODE_ENV === 'test') {
      this.sent.push(msg);
      return;
    }
    this.log.log(`[email] to=${msg.to} user=${msg.userId} type=${msg.type}`);
  }
}
