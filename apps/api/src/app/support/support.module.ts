import { Module } from '@nestjs/common';
import { NotificationsModule } from '../notifications/notifications.module';
import { SupportController } from './support.controller';
import { SupportService } from './support.service';
import { SupportAiService } from './support-ai.service';

@Module({
  imports: [NotificationsModule],
  controllers: [SupportController],
  providers: [SupportService, SupportAiService],
  exports: [SupportService],
})
export class SupportModule {}
