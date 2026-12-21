import { Inject, Injectable, Logger } from '@nestjs/common';
import { ApiError, FieldError } from '../common/api-error';
import { isUuid, parsePagination, toVnIso } from '../common/time';
import { DbService } from '../database/db.service';
import { EMAIL_SENDER, EmailSender, PUSH_SENDER, PushSender } from './notification-senders';

export type NotificationChannel = 'in_app' | 'push' | 'email';
export type DevicePlatform = 'ios' | 'android';

export interface NotificationItemDto {
  id: string;
  type: string;
  payload: Record<string, unknown>;
  readAt: string | null;
  createdAt: string;
}

interface NotificationRow {
  id: string;
  type: string;
  payload: Record<string, unknown>;
  read_at: Date | null;
  created_at: Date;
}

function mapNotification(r: NotificationRow): NotificationItemDto {
  return {
    id: r.id,
    type: r.type,
    payload: r.payload ?? {},
    readAt: toVnIso(r.read_at),
    createdAt: toVnIso(r.created_at)!,
  };
}

@Injectable()
export class NotificationsService {
  private readonly log = new Logger('NotificationsService');

  constructor(
    private readonly db: DbService,
    @Inject(PUSH_SENDER) private readonly pushSender: PushSender,
    @Inject(EMAIL_SENDER) private readonly emailSender: EmailSender,
  ) {}

  // ------------------------------------------------------------ Push devices

  async registerDevice(
    userId: string,
    input: { pushToken?: unknown; platform?: unknown },
  ): Promise<void> {
    const fields: FieldError[] = [];
    const token = typeof input?.pushToken === 'string' ? input.pushToken.trim() : '';
    const platform = input?.platform;

    if (token.length < 10 || token.length > 512) {
      fields.push({
        field: 'pushToken',
        code: 'INVALID_LENGTH',
        message: 'pushToken phải từ 10 đến 512 ký tự.',
      });
    }
    if (platform !== 'ios' && platform !== 'android') {
      fields.push({
        field: 'platform',
        code: 'INVALID_ENUM',
        message: 'platform phải là ios hoặc android.',
      });
    }
    if (fields.length) throw ApiError.validation(fields);

    await this.db.pool.query(
      `INSERT INTO push_devices (user_id, token, platform, revoked_at)
       VALUES ($1, $2, $3, NULL)
       ON CONFLICT (token) DO UPDATE SET
         user_id = EXCLUDED.user_id,
         platform = EXCLUDED.platform,
         revoked_at = NULL,
         updated_at = now()`,
      [userId, token, platform],
    );
  }

  async revokeDevice(userId: string, pushToken: string): Promise<void> {
    const token = typeof pushToken === 'string' ? pushToken.trim() : '';
    if (!token) return;
    await this.db.pool.query(
      `UPDATE push_devices
          SET revoked_at = now()
        WHERE user_id = $1 AND token = $2 AND revoked_at IS NULL`,
      [userId, token],
    );
  }

  // ------------------------------------------------------------ In-app notifications

  async listNotifications(
    userId: string,
    query: { page?: string; pageSize?: string },
  ): Promise<{ page: number; pageSize: number; total: number; unreadCount: number; items: NotificationItemDto[] }> {
    const { page, pageSize, offset } = parsePagination(query);

    const [countRes, unreadRes, rowsRes] = await Promise.all([
      this.db.pool.query<{ total: number }>(
        `SELECT count(*)::int AS total
           FROM notifications
          WHERE user_id = $1 AND channel = 'in_app'`,
        [userId],
      ),
      this.db.pool.query<{ unread: number }>(
        `SELECT count(*)::int AS unread
           FROM notifications
          WHERE user_id = $1 AND channel = 'in_app' AND read_at IS NULL`,
        [userId],
      ),
      this.db.pool.query<NotificationRow>(
        `SELECT id, type, payload, read_at, created_at
           FROM notifications
          WHERE user_id = $1 AND channel = 'in_app'
          ORDER BY created_at DESC, id DESC
          LIMIT $2 OFFSET $3`,
        [userId, pageSize, offset],
      ),
    ]);

    return {
      page,
      pageSize,
      total: countRes.rows[0]?.total ?? 0,
      unreadCount: unreadRes.rows[0]?.unread ?? 0,
      items: rowsRes.rows.map(mapNotification),
    };
  }

  async markRead(userId: string, notificationId: string): Promise<NotificationItemDto> {
    if (!isUuid(notificationId)) {
      throw new ApiError(404, 'NOT_FOUND', 'Không tìm thấy thông báo.');
    }

    const { rows } = await this.db.pool.query<NotificationRow>(
      `UPDATE notifications
          SET read_at = COALESCE(read_at, now())
        WHERE id = $1 AND user_id = $2 AND channel = 'in_app'
        RETURNING id, type, payload, read_at, created_at`,
      [notificationId, userId],
    );
    if (!rows[0]) {
      throw new ApiError(404, 'NOT_FOUND', 'Không tìm thấy thông báo.');
    }
    return mapNotification(rows[0]);
  }

  async markAllRead(userId: string): Promise<{ updatedCount: number }> {
    const res = await this.db.pool.query(
      `UPDATE notifications
          SET read_at = now()
        WHERE user_id = $1 AND channel = 'in_app' AND read_at IS NULL`,
      [userId],
    );
    return { updatedCount: res.rowCount ?? 0 };
  }

  // ------------------------------------------------------------ Multi-channel idempotent dispatcher

  async dispatch(params: {
    userId: string;
    type: string;
    payload: Record<string, unknown>;
    channels?: NotificationChannel[];
    dedupeKeyPrefix: string;
  }): Promise<void> {
    try {
      const channels = params.channels ?? ['in_app', 'push', 'email'];
      for (const channel of channels) {
        const dedupeKey = `${params.dedupeKeyPrefix}:${channel}`;
        const ins = await this.db.pool.query<{ id: string }>(
          `INSERT INTO notifications (user_id, type, payload, channel, dedupe_key, sent_at)
           VALUES ($1, $2, $3::jsonb, $4, $5, $6)
           ON CONFLICT (user_id, dedupe_key) WHERE dedupe_key IS NOT NULL DO NOTHING
           RETURNING id`,
          [
            params.userId,
            params.type,
            JSON.stringify(params.payload),
            channel,
            dedupeKey,
            channel === 'in_app' ? new Date() : null,
          ],
        );
        const insertedId = ins.rows[0]?.id;
        if (!insertedId) continue; // Already dispatched (NFR-09)

        if (channel === 'push') {
          await this.deliverPush(insertedId, params.userId, params.type, params.payload);
        } else if (channel === 'email') {
          await this.deliverEmail(insertedId, params.userId, params.type, params.payload);
        }
      }
    } catch (err) {
      this.log.error(`Notification dispatch failed (${params.type} -> ${params.userId}): ${String(err)}`);
    }
  }

  async dispatchMany(
    userIds: string[],
    params: {
      type: string;
      payload: Record<string, unknown>;
      channels?: NotificationChannel[];
      dedupeKeyPrefix: string;
    },
  ): Promise<void> {
    const unique = [...new Set(userIds)];
    for (const userId of unique) {
      await this.dispatch({
        userId,
        type: params.type,
        payload: params.payload,
        channels: params.channels,
        dedupeKeyPrefix: `${params.dedupeKeyPrefix}:${userId}`,
      });
    }
  }

  private async deliverPush(
    notificationId: string,
    userId: string,
    type: string,
    payload: Record<string, unknown>,
  ): Promise<void> {
    try {
      const { rows } = await this.db.pool.query<{ token: string; platform: DevicePlatform }>(
        `SELECT token, platform
           FROM push_devices
          WHERE user_id = $1 AND revoked_at IS NULL`,
        [userId],
      );
      for (const dev of rows) {
        try {
          await this.pushSender.send({
            token: dev.token,
            platform: dev.platform,
            userId,
            type,
            payload,
          });
        } catch (sendErr: unknown) {
          const code = (sendErr as { code?: string })?.code;
          if (
            code === 'messaging/registration-token-not-registered' ||
            code === 'messaging/invalid-registration-token'
          ) {
            await this.db.pool.query(
              `UPDATE push_devices SET revoked_at = now() WHERE token = $1 AND revoked_at IS NULL`,
              [dev.token],
            );
          } else {
            throw sendErr;
          }
        }
      }
      await this.db.pool.query(`UPDATE notifications SET sent_at = now() WHERE id = $1`, [notificationId]);
    } catch (err) {
      this.log.warn(`Push delivery failed for notification ${notificationId}: ${String(err)}`);
    }
  }

  private async deliverEmail(
    notificationId: string,
    userId: string,
    type: string,
    payload: Record<string, unknown>,
  ): Promise<void> {
    try {
      const { rows } = await this.db.pool.query<{ email: string | null }>(
        `SELECT email FROM users WHERE id = $1`,
        [userId],
      );
      const email = rows[0]?.email;
      if (email) {
        await this.emailSender.send({ to: email, userId, type, payload });
      }
      await this.db.pool.query(`UPDATE notifications SET sent_at = now() WHERE id = $1`, [notificationId]);
    } catch (err) {
      this.log.warn(`Email delivery failed for notification ${notificationId}: ${String(err)}`);
    }
  }
}
