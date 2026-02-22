import {
  Controller,
  Get,
  Post,
  Patch,
  Body,
  Param,
  Query,
  HttpCode,
  HttpStatus,
} from '@nestjs/common';
import {
  ApiTags,
  ApiOperation,
  ApiResponse,
  ApiBearerAuth,
  ApiParam,
} from '@nestjs/swagger';
import { OrdersService } from './orders.service';
import { CreateOrderDto, OrdersQueryDto } from './dto';
import { CurrentUser } from '../auth/decorators';

@ApiTags('Orders')
@ApiBearerAuth('JWT')
@Controller('orders')
export class OrdersController {
  constructor(private readonly ordersService: OrdersService) {}

  @Post()
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({ summary: 'Créer une commande' })
  @ApiResponse({ status: 201, description: 'Commande créée' })
  @ApiResponse({ status: 400, description: 'Données invalides' })
  create(
    @CurrentUser('id') userId: string,
    @Body() dto: CreateOrderDto,
  ) {
    return this.ordersService.create(userId, dto);
  }

  @Get()
  @ApiOperation({ summary: 'Lister mes commandes' })
  @ApiResponse({ status: 200, description: 'Liste paginée' })
  findMyOrders(
    @CurrentUser('id') userId: string,
    @Query() query: OrdersQueryDto,
  ) {
    return this.ordersService.findByClient(userId, query);
  }

  @Get('delivery-fee')
  @ApiOperation({ summary: 'Calculer les frais de livraison' })
  @ApiResponse({ status: 200, description: 'Frais de livraison' })
  getDeliveryFee(
    @Query('pharmacyId') pharmacyId: string,
    @Query('addressId') addressId: string,
  ) {
    return this.ordersService.getDeliveryFee(pharmacyId, addressId);
  }

  @Get(':id')
  @ApiOperation({ summary: "Détail d'une commande" })
  @ApiParam({ name: 'id', description: 'ID de la commande' })
  @ApiResponse({ status: 200, description: 'Détail commande' })
  @ApiResponse({ status: 404, description: 'Commande introuvable' })
  findById(
    @CurrentUser('id') userId: string,
    @Param('id') orderId: string,
  ) {
    return this.ordersService.findById(userId, orderId);
  }

  @Patch(':id/cancel')
  @ApiOperation({ summary: 'Annuler une commande' })
  @ApiParam({ name: 'id', description: 'ID de la commande' })
  @ApiResponse({ status: 200, description: 'Commande annulée' })
  @ApiResponse({ status: 400, description: 'Annulation impossible' })
  cancel(
    @CurrentUser('id') userId: string,
    @Param('id') orderId: string,
    @Body('reason') reason?: string,
  ) {
    return this.ordersService.cancel(userId, orderId, reason);
  }

  // TODO: Phase 2.7 — GET /orders/:id/messages, POST /orders/:id/messages
  // TODO: Phase 2.9 — POST /orders/:id/review
}
