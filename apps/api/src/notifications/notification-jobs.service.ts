import { Injectable, Logger, OnModuleDestroy, OnModuleInit } from '@nestjs/common';
import { DbService } from '../database/db.service';
import { NotificationsService } from './notifications.service';

@Injectable()
export class NotificationJobsService implements OnModuleInit, OnModuleDestroy {
  private readonly log = new Logger('NotificationJobs');
  private timer: NodeJS.Timeout | null = null;

  constructor(
    private readonly db: DbService,
    private readonly notifications: NotificationsService,
  ) {}

  onModuleInit(): void {
    if (process.env.NOTIFICATION_JOBS_ENABLED !== 'true' || process.env.NODE_ENV === 'test') {
      return;
    }
    const intervalMs = Number(process.env.NOTIFICATION_JOBS_INTERVAL_MS || 60_000);
    this.timer = setInterval(() => {
      void this.runAll().catch((err) => this.log.error(`Job cycle failed: ${String(err)}`));
    }, intervalMs);
  }

  onModuleDestroy(): void {
    if (this.timer) {
      clearInterval(this.timer);
      this.timer = null;
    }
  }

  async runAll(now = new Date()): Promise<{ remindersSent: number; expiredClosed: number }> {
    const [remindersSent, expiredClosed] = await Promise.all([
      this.runTeeTimeReminders(now),
      this.runExpiredRecruitmentJob(now),
    ]);
    return { remindersSent, expiredClosed };
  }

  /**
   * Sends 24-hour tee-time reminders to the Host and accepted members of confirmed/ready Flights.
   * Safe to re-run: deduplicated via `notifications_dedupe_key`.
   */
  async runTeeTimeReminders(now = new Date()): Promise<number> {
    const horizon = new Date(now.getTime() + 24 * 3600_000);
    const { rows } = await this.db.pool.query<{
      flight_id: string;
      course_name: string;
      tee_time: Date;
      schedule_version: number;
      user_ids: string[];
    }>(
      `SELECT f.id AS flight_id,
              c.name AS course_name,
              f.tee_time,
              f.schedule_version,
              array_agg(DISTINCT fm.user_id) FILTER (WHERE fm.user_id IS NOT NULL) AS user_ids
         FROM flights f
         JOIN courses c ON c.id = f.course_id
         JOIN flight_members fm ON fm.flight_id = f.id
        WHERE f.status IN ('ready', 'confirmed')
          AND f.tee_time > $1
          AND f.tee_time <= $2
          AND fm.status = 'accepted'
        GROUP BY f.id, c.name, f.tee_time, f.schedule_version`,
      [now.toISOString(), horizon.toISOString()],
    );

    let count = 0;
    for (const row of rows) {
      if (!row.user_ids?.length) continue;
      await this.notifications.dispatchMany(row.user_ids, {
        type: 'flight_reminder_24h',
        payload: {
          flightId: row.flight_id,
          courseName: row.course_name,
          teeTime: row.tee_time.toISOString(),
          scheduleVersion: row.schedule_version,
        },
        channels: ['in_app', 'push', 'email'],
        dedupeKeyPrefix: `reminder_24h:${row.flight_id}:v${row.schedule_version}`,
      });
      count += 1;
    }
    return count;
  }

  /**
   * Closes recruitment on open Flights whose `recruit_deadline` has passed, declines remaining
   * `requested` join requests, and notifies Host + declined applicants.
   * Safe to re-run: uses `FOR UPDATE SKIP LOCKED`, `recruiting_closed = false`, and dedupe keys.
   */
  async runExpiredRecruitmentJob(now = new Date()): Promise<number> {
    const client = await this.db.pool.connect();
    const expiredFlights: Array<{
      flightId: string;
      hostId: string;
      courseName: string;
      declinedUserIds: string[];
    }> = [];

    try {
      await client.query('BEGIN');
      const { rows: flights } = await client.query<{
        id: string;
        host_id: string;
        course_name: string;
        is_test: boolean;
      }>(
        `SELECT f.id, f.host_id, c.name AS course_name, f.is_test
           FROM flights f
           JOIN courses c ON c.id = f.course_id
          WHERE f.status IN ('recruiting', 'ready')
            AND f.recruiting_closed = false
            AND f.recruit_deadline <= $1
          FOR UPDATE OF f SKIP LOCKED`,
        [now.toISOString()],
      );

      for (const f of flights) {
        await client.query(
          `UPDATE flights
              SET recruiting_closed = true,
                  row_version = row_version + 1
            WHERE id = $1`,
          [f.id],
        );

        const decRes = await client.query<{ user_id: string }>(
          `UPDATE flight_members
              SET status = 'declined'
            WHERE flight_id = $1 AND status = 'requested' AND user_id IS NOT NULL
            RETURNING user_id`,
          [f.id],
        );

        await client.query(
          `INSERT INTO events (type, entity_type, entity_id, actor_role, payload, is_test)
           VALUES ('flight.recruiting_closed', 'flight', $1, 'system', $2::jsonb, $3)`,
          [f.id, JSON.stringify({ reason: 'deadline_expired', declinedCount: decRes.rowCount ?? 0 }), f.is_test],
        );

        expiredFlights.push({
          flightId: f.id,
          hostId: f.host_id,
          courseName: f.course_name,
          declinedUserIds: decRes.rows.map((r) => r.user_id),
        });
      }
      await client.query('COMMIT');
    } catch (err) {
      await client.query('ROLLBACK');
      throw err;
    } finally {
      client.release();
    }

    for (const item of expiredFlights) {
      await this.notifications.dispatch({
        userId: item.hostId,
        type: 'recruitment_expired',
        payload: { flightId: item.flightId, courseName: item.courseName },
        channels: ['in_app', 'push', 'email'],
        dedupeKeyPrefix: `recruit_expired:${item.flightId}:${item.hostId}`,
      });

      if (item.declinedUserIds.length) {
        await this.notifications.dispatchMany(item.declinedUserIds, {
          type: 'member_declined_expired',
          payload: { flightId: item.flightId, courseName: item.courseName },
          channels: ['in_app', 'push'],
          dedupeKeyPrefix: `recruit_expired_declined:${item.flightId}`,
        });
      }
    }

    return expiredFlights.length;
  }
}
