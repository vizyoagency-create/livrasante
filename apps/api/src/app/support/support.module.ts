import { Module, forwardRef } from '@nestjs/common';
import { NotificationsModule } from '../notifications/notifications.module';
import { ChatModule } from '../chat/chat.module';
import { SupportController } from './support.controller';
import { SupportService } from './support.service';
import { SupportAiService } from './support-ai.service';
import { SpeechService } from './speech.service';

@Module({
  imports: [NotificationsModule, forwardRef(() => ChatModule)],
  controllers: [SupportController],
  providers: [SupportService, SupportAiService, SpeechService],
  exports: [SupportService],
})
export class SupportModule {}
