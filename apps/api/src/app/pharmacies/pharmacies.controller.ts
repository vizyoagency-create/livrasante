import { Controller, Get, Param, Patch, Query, Body } from '@nestjs/common';
import {
  ApiTags,
  ApiOperation,
  ApiResponse,
  ApiBearerAuth,
  ApiParam,
} from '@nestjs/swagger';
import { PharmaciesService } from './pharmacies.service';
import {
  NearbyPharmaciesQueryDto,
  PharmacyProductsQueryDto,
  UpdatePharmacyProfileDto,
} from './dto';
import { CurrentUser } from '../auth/decorators';
import { Roles } from '../auth/decorators';

@ApiTags('Pharmacies')
@ApiBearerAuth('JWT')
@Controller('pharmacies')
export class PharmaciesController {
  constructor(private readonly pharmaciesService: PharmaciesService) {}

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
