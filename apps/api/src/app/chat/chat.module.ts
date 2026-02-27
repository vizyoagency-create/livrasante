import { Module, forwardRef } from '@nestjs/common';
import { ChatGateway } from './chat.gateway';
import { ChatService } from './chat.service';
import { UsersModule } from '../users/users.module';
import { DriversModule } from '../drivers/drivers.module';
import { OrdersModule } from '../orders/orders.module';

@Module({
  imports: [UsersModule, DriversModule, forwardRef(() => OrdersModule)],
  providers: [ChatGateway, ChatService],
  exports: [ChatService, ChatGateway],
})
export class ChatModule {}
