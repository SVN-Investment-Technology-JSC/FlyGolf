import { Injectable, Logger } from '@nestjs/common';
import { readFileSync } from 'node:fs';
import { App, cert, getApps, initializeApp, ServiceAccount } from 'firebase-admin/app';
import { getMessaging } from 'firebase-admin/messaging';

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

function toFcmData(type: string, payload: Record<string, unknown>): Record<string, string> {
  const data: Record<string, string> = { type };
  for (const [key, value] of Object.entries(payload)) {
    if (value !== undefined && value !== null) {
      data[key] = typeof value === 'string' ? value : String(value);
    }
  }
  return data;
}

@Injectable()
export class LogPushSender implements PushSender {
  private readonly log = new Logger('PushSender');
  readonly sent: PushMessage[] = [];
  private fcmApp: App | null = null;
  private fcmInitAttempted = false;

  private getFcmApp(): App | null {
    if (process.env.NODE_ENV === 'test') return null;
    const raw = process.env.FIREBASE_SERVICE_ACCOUNT?.trim();
    if (!raw) return null;
    if (this.fcmInitAttempted) return this.fcmApp;
    this.fcmInitAttempted = true;
    try {
      if (getApps().length > 0) {
        this.fcmApp = getApps()[0];
        return this.fcmApp;
      }
      const jsonStr = raw.startsWith('{') ? raw : readFileSync(raw, 'utf8');
      const sa = JSON.parse(jsonStr) as ServiceAccount;
      this.fcmApp = initializeApp({ credential: cert(sa) });
      return this.fcmApp;
    } catch (err) {
      this.log.error(`Failed to initialize Firebase Admin SDK: ${String(err)}`);
      return null;
    }
  }

  async send(msg: PushMessage): Promise<void> {
    if (process.env.NODE_ENV === 'test') {
      this.sent.push(msg);
      return;
    }
    const app = this.getFcmApp();
    if (!app) {
      this.log.log(`[push:${msg.platform}] user=${msg.userId} type=${msg.type}`);
      return;
    }
    const courseName = typeof msg.payload.courseName === 'string' ? msg.payload.courseName : 'FlyGolf';
    await getMessaging(app).send({
      token: msg.token,
      notification: {
        title: courseName,
        body: msg.type,
      },
      data: toFcmData(msg.type, msg.payload),
    });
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
    const webhookUrl = process.env.EMAIL_WEBHOOK_URL?.trim();
    if (!webhookUrl) {
      this.log.log(`[email] to=${msg.to} user=${msg.userId} type=${msg.type}`);
      return;
    }
    const res = await fetch(webhookUrl, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify(msg),
    });
    if (!res.ok) {
      throw new Error(`Email webhook returned HTTP ${res.status}`);
    }
  }
}
