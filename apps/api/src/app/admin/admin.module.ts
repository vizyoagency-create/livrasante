import { Module, forwardRef } from '@nestjs/common';
import { AdminController } from './admin.controller';
import { AdminService } from './admin.service';
import { UploadModule } from '../upload/upload.module';
import { PaymentsModule } from '../payments/payments.module';
import { NotificationsModule } from '../notifications/notifications.module';
import { ChatModule } from '../chat/chat.module';
import { OrdersModule } from '../orders/orders.module';

@Module({
  imports: [
    UploadModule,
    PaymentsModule,
    NotificationsModule,
    forwardRef(() => ChatModule),
    forwardRef(() => OrdersModule),
  ],
  controllers: [AdminController],
  providers: [AdminService],
  exports: [AdminService],
})
export class AdminModule {}
