import {
  Controller,
  Get,
  Post,
  Param,
  Patch,
  Delete,
  Query,
  Body,
} from '@nestjs/common';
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
  CreateProductDto,
  UpdateProductDto,
  PharmacyStatsQueryDto,
  SearchProductsQueryDto,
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

  // ─── Pharmacy Statistics ──────────────────────────────────────

  @Get('me/stats')
  @Roles('PHARMACY')
  @ApiOperation({
    summary: 'Statistiques agrégées',
    description: 'KPIs et données graphiques pour la période sélectionnée',
  })
  @ApiResponse({ status: 200, description: 'Statistiques pharmacie' })
  async getMyStats(
    @CurrentUser('id') userId: string,
    @Query() query: PharmacyStatsQueryDto,
  ) {
    const pharmacy = await this.pharmaciesService.getProfile(userId);
    return this.pharmaciesService.getPharmacyStats(
      pharmacy.id,
      query.period ?? 'week',
    );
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

  // ─── Pharmacy Products CRUD ───────────────────────────────────

  @Get('me/products/categories')
  @Roles('PHARMACY')
  @ApiOperation({
    summary: 'Catégories de mes produits',
    description: 'Liste des catégories existantes dans mon catalogue',
  })
  @ApiResponse({ status: 200, description: 'Liste des catégories' })
  async getMyCategories(@CurrentUser('id') userId: string) {
    const pharmacy = await this.pharmaciesService.getProfile(userId);
    return this.pharmaciesService.findMyCategories(pharmacy.id);
  }

  @Get('me/products')
  @Roles('PHARMACY')
  @ApiOperation({
    summary: 'Liste de mes produits',
    description: 'Liste paginée de tous mes produits (stock et hors stock)',
  })
  @ApiResponse({ status: 200, description: 'Liste paginée des produits' })
  async getMyProducts(
    @CurrentUser('id') userId: string,
    @Query() query: PharmacyProductsQueryDto,
  ) {
    const pharmacy = await this.pharmaciesService.getProfile(userId);
    return this.pharmaciesService.findMyProducts(pharmacy.id, query);
  }

  @Post('me/products')
  @Roles('PHARMACY')
  @ApiOperation({
    summary: 'Ajouter un produit',
    description: 'Crée un nouveau produit dans mon catalogue',
  })
  @ApiResponse({ status: 201, description: 'Produit créé' })
  async createMyProduct(
    @CurrentUser('id') userId: string,
    @Body() dto: CreateProductDto,
  ) {
    const pharmacy = await this.pharmaciesService.getProfile(userId);
    return this.pharmaciesService.createProduct(pharmacy.id, dto);
  }

  @Get('me/products/:productId')
  @Roles('PHARMACY')
  @ApiOperation({
    summary: "Détail d'un de mes produits",
    description: 'Retourne le détail complet du produit',
  })
  @ApiParam({ name: 'productId', description: 'ID du produit' })
  @ApiResponse({ status: 200, description: 'Détail produit' })
  @ApiResponse({ status: 404, description: 'Produit introuvable' })
  async getMyProduct(
    @CurrentUser('id') userId: string,
    @Param('productId') productId: string,
  ) {
    const pharmacy = await this.pharmaciesService.getProfile(userId);
    return this.pharmaciesService.findMyProductById(pharmacy.id, productId);
  }

  @Patch('me/products/:productId')
  @Roles('PHARMACY')
  @ApiOperation({
    summary: 'Modifier un produit',
    description: 'Mise à jour partielle des informations produit',
  })
  @ApiParam({ name: 'productId', description: 'ID du produit' })
  @ApiResponse({ status: 200, description: 'Produit mis à jour' })
  @ApiResponse({ status: 404, description: 'Produit introuvable' })
  async updateMyProduct(
    @CurrentUser('id') userId: string,
    @Param('productId') productId: string,
    @Body() dto: UpdateProductDto,
  ) {
    const pharmacy = await this.pharmaciesService.getProfile(userId);
    return this.pharmaciesService.updateProduct(pharmacy.id, productId, dto);
  }

  @Delete('me/products/:productId')
  @Roles('PHARMACY')
  @ApiOperation({
    summary: 'Supprimer un produit',
    description: 'Supprime un produit (impossible si lié à des commandes actives)',
  })
  @ApiParam({ name: 'productId', description: 'ID du produit' })
  @ApiResponse({ status: 200, description: 'Produit supprimé' })
  @ApiResponse({ status: 403, description: 'Produit lié à des commandes actives' })
  @ApiResponse({ status: 404, description: 'Produit introuvable' })
  async deleteMyProduct(
    @CurrentUser('id') userId: string,
    @Param('productId') productId: string,
  ) {
    const pharmacy = await this.pharmaciesService.getProfile(userId);
    return this.pharmaciesService.deleteProduct(pharmacy.id, productId);
  }

  @Patch('me/products/:productId/toggle-stock')
  @Roles('PHARMACY')
  @ApiOperation({
    summary: 'Basculer le statut de stock',
    description: 'Bascule entre "en stock" et "hors stock"',
  })
  @ApiParam({ name: 'productId', description: 'ID du produit' })
  @ApiResponse({ status: 200, description: 'Statut stock mis à jour' })
  @ApiResponse({ status: 404, description: 'Produit introuvable' })
  async toggleMyProductStock(
    @CurrentUser('id') userId: string,
    @Param('productId') productId: string,
  ) {
    const pharmacy = await this.pharmaciesService.getProfile(userId);
    return this.pharmaciesService.toggleProductStock(pharmacy.id, productId);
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

  @Get('search-products')
  @ApiOperation({
    summary: 'Rechercher un produit dans les pharmacies à proximité',
    description:
      'Retourne les pharmacies ayant le produit en stock, triées par prix',
  })
  @ApiResponse({ status: 200, description: 'Pharmacies avec produit trouvé' })
  searchProducts(@Query() query: SearchProductsQueryDto) {
    return this.pharmaciesService.searchProductsNearby(query);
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
