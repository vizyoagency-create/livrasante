import { Controller, Get, Param, Patch, Query, Body } from '@nestjs/common';
import {
  ApiTags,
  ApiOperation,
  ApiResponse,
  ApiBearerAuth,
  ApiParam,
} from '@nestjs/swagger';
import { PharmaciesService } from './pharmacies.service';
import { OrdersService } from '../orders/orders.service';
import {
  NearbyPharmaciesQueryDto,
  PharmacyProductsQueryDto,
  UpdatePharmacyProfileDto,
  PharmacyOrdersQueryDto,
  RefuseOrderDto,
  SetPriceDto,
} from './dto';
import { CurrentUser } from '../auth/decorators';
import { Roles } from '../auth/decorators';

@ApiTags('Pharmacies')
@ApiBearerAuth('JWT')
@Controller('pharmacies')
export class PharmaciesController {
  constructor(
    private readonly pharmaciesService: PharmaciesService,
    private readonly ordersService: OrdersService,
  ) {}

  // ─── Authenticated Pharmacy Profile ─────────────────────────

  @Get('me')
  @Roles('PHARMACY')
  @ApiOperation({
    summary: 'Profil de ma pharmacie',
    description: "Retourne le profil complet de la pharmacie de l'utilisateur connecté",
  })
  @ApiResponse({ status: 200, description: 'Profil pharmacie' })
  @ApiResponse({ status: 404, description: 'Pharmacie introuvable' })
  getMyProfile(@CurrentUser('id') userId: string) {
    return this.pharmaciesService.getProfile(userId);
  }

  @Patch('me')
  @Roles('PHARMACY')
  @ApiOperation({
    summary: 'Mettre à jour ma pharmacie',
    description: 'Mise à jour des informations, horaires, statut en ligne',
  })
  @ApiResponse({ status: 200, description: 'Pharmacie mise à jour' })
  @ApiResponse({ status: 404, description: 'Pharmacie introuvable' })
  updateMyProfile(
    @CurrentUser('id') userId: string,
    @Body() dto: UpdatePharmacyProfileDto,
  ) {
    return this.pharmaciesService.updateProfile(userId, dto);
  }

  // ─── Pharmacy Orders ──────────────────────────────────────────

  @Get('me/orders/stats')
  @Roles('PHARMACY')
  @ApiOperation({
    summary: 'Statistiques commandes en temps réel',
    description: 'Compteurs par statut pour le dashboard pharmacie',
  })
  @ApiResponse({ status: 200, description: 'Compteurs commandes' })
  async getMyOrderStats(@CurrentUser('id') userId: string) {
    const pharmacy = await this.pharmaciesService.getProfile(userId);
    return this.ordersService.getPharmacyOrderStats(pharmacy.id);
  }

  @Get('me/orders')
  @Roles('PHARMACY')
  @ApiOperation({
    summary: 'Liste des commandes de ma pharmacie',
    description: 'Liste paginée avec filtres par statut et date',
  })
  @ApiResponse({ status: 200, description: 'Liste commandes paginée' })
  async getMyOrders(
    @CurrentUser('id') userId: string,
    @Query() query: PharmacyOrdersQueryDto,
  ) {
    const pharmacy = await this.pharmaciesService.getProfile(userId);
    return this.ordersService.findByPharmacy(pharmacy.id, query);
  }

  @Get('me/orders/:orderId')
  @Roles('PHARMACY')
  @ApiOperation({
    summary: 'Détail commande pharmacie',
    description: 'Détail complet avec client, items, chat, paiement',
  })
  @ApiParam({ name: 'orderId', description: 'ID de la commande' })
  @ApiResponse({ status: 200, description: 'Détail commande' })
  @ApiResponse({ status: 404, description: 'Commande introuvable' })
  async getMyOrder(
    @CurrentUser('id') userId: string,
    @Param('orderId') orderId: string,
  ) {
    const pharmacy = await this.pharmaciesService.getProfile(userId);
    return this.ordersService.findByPharmacyAndId(pharmacy.id, orderId);
  }

  @Patch('me/orders/:orderId/accept')
  @Roles('PHARMACY')
  @ApiOperation({
    summary: 'Accepter une commande',
    description: 'Transition PENDING_PHARMACY → ACCEPTED',
  })
  @ApiParam({ name: 'orderId', description: 'ID de la commande' })
  @ApiResponse({ status: 200, description: 'Commande acceptée' })
  @ApiResponse({ status: 400, description: 'Transition impossible' })
  async acceptOrder(
    @CurrentUser('id') userId: string,
    @Param('orderId') orderId: string,
  ) {
    const pharmacy = await this.pharmaciesService.getProfile(userId);
    return this.ordersService.acceptOrder(pharmacy.id, orderId);
  }

  @Patch('me/orders/:orderId/refuse')
  @Roles('PHARMACY')
  @ApiOperation({
    summary: 'Refuser une commande',
    description: 'Transition PENDING_PHARMACY → REFUSED avec motif obligatoire',
  })
  @ApiParam({ name: 'orderId', description: 'ID de la commande' })
  @ApiResponse({ status: 200, description: 'Commande refusée' })
  @ApiResponse({ status: 400, description: 'Transition impossible' })
  async refuseOrder(
    @CurrentUser('id') userId: string,
    @Param('orderId') orderId: string,
    @Body() dto: RefuseOrderDto,
  ) {
    const pharmacy = await this.pharmaciesService.getProfile(userId);
    return this.ordersService.refuseOrder(pharmacy.id, orderId, dto.reason);
  }

  @Patch('me/orders/:orderId/set-price')
  @Roles('PHARMACY')
  @ApiOperation({
    summary: 'Définir les prix des médicaments',
    description: "Mise à jour des prix unitaires des articles d'ordonnance",
  })
  @ApiParam({ name: 'orderId', description: 'ID de la commande' })
  @ApiResponse({ status: 200, description: 'Prix mis à jour' })
  @ApiResponse({ status: 400, description: 'Commande non acceptée ou article invalide' })
  async setOrderPrices(
    @CurrentUser('id') userId: string,
    @Param('orderId') orderId: string,
    @Body() dto: SetPriceDto,
  ) {
    const pharmacy = await this.pharmaciesService.getProfile(userId);
    return this.ordersService.setPrices(pharmacy.id, orderId, dto.items);
  }

  @Patch('me/orders/:orderId/ready')
  @Roles('PHARMACY')
  @ApiOperation({
    summary: 'Marquer une commande comme prête',
    description: 'Transition ACCEPTED → READY (colis prêt, recherche livreur)',
  })
  @ApiParam({ name: 'orderId', description: 'ID de la commande' })
  @ApiResponse({ status: 200, description: 'Commande prête' })
  @ApiResponse({ status: 400, description: 'Transition impossible' })
  async readyOrder(
    @CurrentUser('id') userId: string,
    @Param('orderId') orderId: string,
  ) {
    const pharmacy = await this.pharmaciesService.getProfile(userId);
    return this.ordersService.readyOrder(pharmacy.id, orderId);
  }

  // ─── Public Pharmacy Discovery ──────────────────────────────

  @Get()
  @ApiOperation({
    summary: 'Lister les pharmacies à proximité',
    description: 'Retourne les pharmacies validées triées par distance',
  })
  @ApiResponse({ status: 200, description: 'Liste des pharmacies' })
  findNearby(@Query() query: NearbyPharmaciesQueryDto) {
    return this.pharmaciesService.findNearby(query);
  }

  @Get(':id')
  @ApiOperation({ summary: "Détail d'une pharmacie" })
  @ApiParam({ name: 'id', description: 'ID de la pharmacie' })
  @ApiResponse({ status: 200, description: 'Détail pharmacie' })
  @ApiResponse({ status: 404, description: 'Pharmacie introuvable' })
  findById(@Param('id') id: string) {
    return this.pharmaciesService.findById(id);
  }

  @Get(':id/products')
  @ApiOperation({
    summary: 'Catalogue produits de la pharmacie',
    description: 'Liste paginée des produits en stock, filtrable par catégorie',
  })
  @ApiParam({ name: 'id', description: 'ID de la pharmacie' })
  @ApiResponse({ status: 200, description: 'Catalogue paginé' })
  @ApiResponse({ status: 404, description: 'Pharmacie introuvable' })
  findProducts(
    @Param('id') id: string,
    @Query() query: PharmacyProductsQueryDto,
  ) {
    return this.pharmaciesService.findProducts(id, query);
  }

  @Get(':id/categories')
  @ApiOperation({ summary: 'Catégories de produits disponibles' })
  @ApiParam({ name: 'id', description: 'ID de la pharmacie' })
  @ApiResponse({ status: 200, description: 'Liste des catégories' })
  @ApiResponse({ status: 404, description: 'Pharmacie introuvable' })
  findCategories(@Param('id') id: string) {
    return this.pharmaciesService.findCategories(id);
  }
}
