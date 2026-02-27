import { Module, forwardRef } from '@nestjs/common';
import { OrdersController } from './orders.controller';
import { OrdersService } from './orders.service';
import { DriverAssignmentService } from './driver-assignment.service';
import { ChatModule } from '../chat/chat.module';
import { NotificationsModule } from '../notifications/notifications.module';
import { DriversModule } from '../drivers/drivers.module';

@Module({
  imports: [
    forwardRef(() => ChatModule),
    NotificationsModule,
    forwardRef(() => DriversModule),
  ],
  controllers: [OrdersController],
  providers: [OrdersService, DriverAssignmentService],
  exports: [OrdersService, DriverAssignmentService],
})
export class OrdersModule {}
