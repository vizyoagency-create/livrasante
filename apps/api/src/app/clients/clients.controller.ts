import {
  Controller,
  Get,
  Patch,
  Post,
  Delete,
  Body,
  Param,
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
import { ClientsService } from './clients.service';
import { UpdateClientProfileDto, CreateAddressDto, UpdateAddressDto } from './dto';
import { CurrentUser } from '../auth/decorators';

@ApiTags('Clients')
@ApiBearerAuth('JWT')
@Controller('clients')
export class ClientsController {
  constructor(private readonly clientsService: ClientsService) {}

  // ─── Profile ───────────────────────────────────────────────

  @Get('me')
  @ApiOperation({ summary: 'Récupérer le profil client courant' })
  @ApiResponse({ status: 200, description: 'Profil client' })
  @ApiResponse({ status: 401, description: 'Non authentifié' })
  getProfile(@CurrentUser('id') userId: string) {
    return this.clientsService.getProfile(userId);
  }

  @Patch('me')
  @ApiOperation({ summary: 'Mettre à jour le profil client' })
  @ApiResponse({ status: 200, description: 'Profil mis à jour' })
  @ApiResponse({ status: 401, description: 'Non authentifié' })
  updateProfile(
    @CurrentUser('id') userId: string,
    @Body() dto: UpdateClientProfileDto,
  ) {
    return this.clientsService.updateProfile(userId, dto);
  }

  // ─── Addresses ─────────────────────────────────────────────

  @Get('me/addresses')
  @ApiOperation({ summary: 'Lister les adresses du client' })
  @ApiResponse({ status: 200, description: 'Liste des adresses' })
  @ApiResponse({ status: 401, description: 'Non authentifié' })
  getAddresses(@CurrentUser('id') userId: string) {
    return this.clientsService.getAddresses(userId);
  }

  @Post('me/addresses')
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({ summary: 'Ajouter une adresse' })
  @ApiResponse({ status: 201, description: 'Adresse créée' })
  @ApiResponse({ status: 401, description: 'Non authentifié' })
  createAddress(
    @CurrentUser('id') userId: string,
    @Body() dto: CreateAddressDto,
  ) {
    return this.clientsService.createAddress(userId, dto);
  }

  @Patch('me/addresses/:id')
  @ApiOperation({ summary: 'Modifier une adresse' })
  @ApiParam({ name: 'id', description: "ID de l'adresse" })
  @ApiResponse({ status: 200, description: 'Adresse mise à jour' })
  @ApiResponse({ status: 404, description: 'Adresse introuvable' })
  @ApiResponse({ status: 401, description: 'Non authentifié' })
  updateAddress(
    @CurrentUser('id') userId: string,
    @Param('id') addressId: string,
    @Body() dto: UpdateAddressDto,
  ) {
    return this.clientsService.updateAddress(userId, addressId, dto);
  }

  @Delete('me/addresses/:id')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Supprimer une adresse' })
  @ApiParam({ name: 'id', description: "ID de l'adresse" })
  @ApiResponse({ status: 200, description: 'Adresse supprimée' })
  @ApiResponse({ status: 404, description: 'Adresse introuvable' })
  @ApiResponse({ status: 401, description: 'Non authentifié' })
  deleteAddress(
    @CurrentUser('id') userId: string,
    @Param('id') addressId: string,
  ) {
    return this.clientsService.deleteAddress(userId, addressId);
  }
}
