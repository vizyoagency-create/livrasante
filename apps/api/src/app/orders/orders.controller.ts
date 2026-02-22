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
import { CreateOrderDto, OrdersQueryDto, UpdateOrderStatusDto } from './dto';
import { CurrentUser } from '../auth/decorators';
import { ChatService } from '../chat/chat.service';

@ApiTags('Orders')
@ApiBearerAuth('JWT')
@Controller('orders')
export class OrdersController {
  constructor(
    private readonly ordersService: OrdersService,
    private readonly chatService: ChatService,
  ) {}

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

  @Post(':id/reorder')
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({ summary: 'Re-commander une commande existante' })
  @ApiParam({ name: 'id', description: 'ID de la commande originale' })
  @ApiResponse({ status: 201, description: 'Nouvelle commande créée' })
  @ApiResponse({ status: 404, description: 'Commande introuvable' })
  reorder(
    @CurrentUser('id') userId: string,
    @Param('id') orderId: string,
  ) {
    return this.ordersService.reorder(userId, orderId);
  }

  // ─── Update Status (simulation / pharmacy / driver) ────────

  @Patch(':id/status')
  @ApiOperation({
    summary: 'Changer le statut d\'une commande',
    description: 'Utilisé par la pharmacie, le livreur ou pour simuler le flux en dev. ' +
      'Transitions autorisées : CREATED→PENDING_PHARMACY→ACCEPTED→READY→DRIVER_ASSIGNED→PICKED_UP→IN_DELIVERY→DELIVERED',
  })
  @ApiParam({ name: 'id', description: 'ID de la commande' })
  @ApiResponse({ status: 200, description: 'Statut mis à jour' })
  @ApiResponse({ status: 400, description: 'Transition non autorisée' })
  @ApiResponse({ status: 404, description: 'Commande introuvable' })
  updateStatus(
    @Param('id') orderId: string,
    @Body() dto: UpdateOrderStatusDto,
  ) {
    return this.ordersService.updateStatus(orderId, dto.status, {
      driverId: dto.driverId,
      refusalReason: dto.refusalReason,
    });
  }

  // ─── Chat Messages ──────────────────────────────────────────

  @Get(':id/messages')
  @ApiOperation({ summary: 'Historique des messages' })
  @ApiParam({ name: 'id', description: 'ID de la commande' })
  @ApiResponse({ status: 200, description: 'Liste des messages' })
  getMessages(
    @CurrentUser('id') userId: string,
    @Param('id') orderId: string,
  ) {
    return this.chatService.getMessages(userId, orderId);
  }

  @Post(':id/messages')
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({ summary: 'Envoyer un message' })
  @ApiParam({ name: 'id', description: 'ID de la commande' })
  @ApiResponse({ status: 201, description: 'Message envoyé' })
  sendMessage(
    @CurrentUser('id') userId: string,
    @Param('id') orderId: string,
    @Body('content') content: string,
    @Body('imageUrl') imageUrl?: string,
  ) {
    return this.chatService.sendMessage(userId, orderId, content, imageUrl);
  }

  @Patch(':id/messages/read')
  @ApiOperation({ summary: 'Marquer les messages comme lus' })
  @ApiParam({ name: 'id', description: 'ID de la commande' })
  @ApiResponse({ status: 200, description: 'Messages marqués comme lus' })
  markMessagesAsRead(
    @CurrentUser('id') userId: string,
    @Param('id') orderId: string,
  ) {
    return this.chatService.markAsRead(userId, orderId);
  }

  // ─── Review ────────────────────────────────────────────────

  @Post(':id/review')
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({ summary: 'Noter le livreur' })
  @ApiParam({ name: 'id', description: 'ID de la commande' })
  @ApiResponse({ status: 201, description: 'Avis créé' })
  @ApiResponse({ status: 400, description: 'Notation impossible' })
  createReview(
    @CurrentUser('id') userId: string,
    @Param('id') orderId: string,
    @Body('rating') rating: number,
    @Body('comment') comment?: string,
  ) {
    return this.ordersService.createReview(userId, orderId, rating, comment);
  }
}
