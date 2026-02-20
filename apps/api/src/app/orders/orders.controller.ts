import { Controller } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { OrdersService } from './orders.service';

@ApiTags('Orders')
@Controller('orders')
export class OrdersController {
  constructor(private readonly ordersService: OrdersService) {}

  // TODO: Phase 2 — POST /orders, GET /orders, GET /orders/:id, POST /orders/:id/reorder
  // TODO: Phase 2 — POST /orders/:id/review, GET /orders/:id/messages, POST /orders/:id/messages
}
