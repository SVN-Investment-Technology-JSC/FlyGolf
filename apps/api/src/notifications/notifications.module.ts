import { Global, Module } from '@nestjs/common';
import { NotificationJobsService } from './notification-jobs.service';
import { NotificationsController } from './notifications.controller';
import { EMAIL_SENDER, LogEmailSender, LogPushSender, PUSH_SENDER } from './notification-senders';
import { NotificationsService } from './notifications.service';

@Global()
@Module({
  controllers: [NotificationsController],
  providers: [
    LogPushSender,
    LogEmailSender,
    { provide: PUSH_SENDER, useExisting: LogPushSender },
    { provide: EMAIL_SENDER, useExisting: LogEmailSender },
    NotificationsService,
    NotificationJobsService,
  ],
  exports: [NotificationsService, NotificationJobsService, LogPushSender, LogEmailSender],
})
export class NotificationsModule {}
