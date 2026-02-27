import { Body, Controller, Get, Patch } from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiOperation,
  ApiResponse,
  ApiTags,
} from '@nestjs/swagger';
import { CurrentUser, Roles } from '../auth/decorators';
import { DriversService } from './drivers.service';
import { UpdateDriverDto, UpdateAvailabilityDto } from './dto';

@ApiTags('Drivers')
@ApiBearerAuth('JWT')
@Controller('drivers')
export class DriversController {
  constructor(private readonly driversService: DriversService) {}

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
}
