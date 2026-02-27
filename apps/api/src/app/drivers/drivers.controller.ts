import { Body, Controller, Get, Inject, Param, Patch, Query, forwardRef } from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiOperation,
  ApiParam,
  ApiQuery,
  ApiResponse,
  ApiTags,
} from '@nestjs/swagger';
import { CurrentUser, Roles } from '../auth/decorators';
import { DriversService } from './drivers.service';
import { OrdersService } from '../orders/orders.service';
import { DriverAssignmentService } from '../orders/driver-assignment.service';
import {
  UpdateDriverDto,
  UpdateAvailabilityDto,
  DeliverOrderDto,
  DriverOrdersQueryDto,
} from './dto';

@ApiTags('Drivers')
@ApiBearerAuth('JWT')
@Controller('drivers')
export class DriversController {
  constructor(
    private readonly driversService: DriversService,
    private readonly ordersService: OrdersService,
    @Inject(forwardRef(() => DriverAssignmentService))
    private readonly driverAssignment: DriverAssignmentService,
  ) {}

  @Get('me')
  @Roles('DRIVER')
  @ApiOperation({ summary: 'Profil livreur courant' })
  @ApiResponse({ status: 200, description: 'Profil du livreur' })
  @ApiResponse({ status: 404, description: 'Profil introuvable' })
  getMyProfile(@CurrentUser('id') userId: string) {
    return this.driversService.getProfile(userId);
  }

  @Patch('me')
  @Roles('DRIVER')
  @ApiOperation({
    summary: 'Mettre à jour le profil livreur',
    description:
      'Mise à jour des documents KYC, véhicule, IBAN du livreur connecté',
  })
  @ApiResponse({ status: 200, description: 'Profil mis à jour' })
  @ApiResponse({ status: 404, description: 'Profil introuvable' })
  updateMyProfile(
    @CurrentUser('id') userId: string,
    @Body() dto: UpdateDriverDto,
  ) {
    return this.driversService.updateProfile(userId, dto);
  }

  @Patch('me/availability')
  @Roles('DRIVER')
  @ApiOperation({ summary: 'Toggle disponibilité livreur' })
  @ApiResponse({ status: 200, description: 'Disponibilité mise à jour' })
  updateAvailability(
    @CurrentUser('id') userId: string,
    @Body() dto: UpdateAvailabilityDto,
  ) {
    return this.driversService.updateAvailability(userId, dto.isAvailable);
  }

  @Get('me/stats/today')
  @Roles('DRIVER')
  @ApiOperation({ summary: 'Statistiques du jour (courses + gains)' })
  @ApiResponse({ status: 200, description: 'Statistiques du jour' })
  getDailyStats(@CurrentUser('id') userId: string) {
    return this.driversService.getDailyStats(userId);
  }

  @Get('me/orders')
  @Roles('DRIVER')
  @ApiOperation({ summary: 'Historique des commandes livreur' })
  @ApiQuery({ name: 'status', required: false })
  @ApiQuery({ name: 'period', required: false, description: 'today, week, month' })
  @ApiQuery({ name: 'page', required: false })
  @ApiQuery({ name: 'limit', required: false })
  @ApiResponse({ status: 200, description: 'Liste paginée des commandes' })
  getOrderHistory(
    @CurrentUser('id') userId: string,
    @Query() query: DriverOrdersQueryDto,
  ) {
    return this.driversService.getOrderHistory(userId, query);
  }

  @Get('me/earnings')
  @Roles('DRIVER')
  @ApiOperation({ summary: 'Statistiques de gains (jour/semaine/mois + breakdown)' })
  @ApiQuery({ name: 'period', required: false, description: 'week ou month (défaut: week)' })
  @ApiResponse({ status: 200, description: 'Gains agrégés + daily breakdown' })
  getEarnings(
    @CurrentUser('id') userId: string,
    @Query('period') period?: string,
  ) {
    return this.driversService.getEarnings(userId, period);
  }

  @Get('me/profile')
  @Roles('DRIVER')
  @ApiOperation({ summary: 'Profil livreur avec note moyenne' })
  @ApiResponse({ status: 200, description: 'Profil complet + rating' })
  getProfileWithRating(@CurrentUser('id') userId: string) {
    return this.driversService.getProfileWithRating(userId);
  }

  // ─── Mission endpoints ────────────────────────────────────────

  @Get('me/orders/:id')
  @Roles('DRIVER')
  @ApiOperation({ summary: 'Détail mission livreur' })
  @ApiParam({ name: 'id', description: 'ID de la commande' })
  @ApiResponse({ status: 200, description: 'Détail de la mission' })
  @ApiResponse({ status: 404, description: 'Mission introuvable' })
  async getMissionDetail(
    @CurrentUser('id') userId: string,
    @Param('id') orderId: string,
  ) {
    const driver = await this.driversService.getProfile(userId);
    return this.ordersService.findByDriver(driver.id, orderId);
  }

  @Patch('me/orders/:id/accept')
  @Roles('DRIVER')
  @ApiOperation({ summary: 'Accepter une mission' })
  @ApiParam({ name: 'id', description: 'ID de la commande' })
  @ApiResponse({ status: 200, description: 'Mission acceptée' })
  async acceptMission(
    @CurrentUser('id') userId: string,
    @Param('id') orderId: string,
  ) {
    const driver = await this.driversService.getProfile(userId);
    const result = await this.ordersService.acceptMission(driver.id, orderId);
    // Cancel the assignment timer since driver accepted via REST
    this.driverAssignment.handleDriverAccept(orderId, userId);
    return result;
  }

  @Patch('me/orders/:id/pickup')
  @Roles('DRIVER')
  @ApiOperation({ summary: 'Colis récupéré à la pharmacie' })
  @ApiParam({ name: 'id', description: 'ID de la commande' })
  @ApiResponse({ status: 200, description: 'Colis récupéré' })
  async pickupOrder(
    @CurrentUser('id') userId: string,
    @Param('id') orderId: string,
  ) {
    const driver = await this.driversService.getProfile(userId);
    return this.ordersService.pickupOrder(driver.id, orderId);
  }

  @Patch('me/orders/:id/start-delivery')
  @Roles('DRIVER')
  @ApiOperation({ summary: 'En route vers le client' })
  @ApiParam({ name: 'id', description: 'ID de la commande' })
  @ApiResponse({ status: 200, description: 'Livraison démarrée' })
  async startDelivery(
    @CurrentUser('id') userId: string,
    @Param('id') orderId: string,
  ) {
    const driver = await this.driversService.getProfile(userId);
    return this.ordersService.startDelivery(driver.id, orderId);
  }

  @Patch('me/orders/:id/deliver')
  @Roles('DRIVER')
  @ApiOperation({ summary: 'Confirmer la livraison' })
  @ApiParam({ name: 'id', description: 'ID de la commande' })
  @ApiResponse({ status: 200, description: 'Livraison confirmée' })
  async deliverOrder(
    @CurrentUser('id') userId: string,
    @Param('id') orderId: string,
    @Body() dto: DeliverOrderDto,
  ) {
    const driver = await this.driversService.getProfile(userId);
    return this.ordersService.deliverOrder(
      driver.id,
      orderId,
      dto.confirmationPhotoUrl,
    );
  }
}
