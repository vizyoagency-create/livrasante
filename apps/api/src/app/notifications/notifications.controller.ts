import {
  Controller,
  Post,
  Delete,
  Body,
  HttpCode,
  HttpStatus,
} from '@nestjs/common';
import {
  ApiTags,
  ApiOperation,
  ApiResponse,
  ApiBearerAuth,
} from '@nestjs/swagger';
import { NotificationsService } from './notifications.service';
import { CurrentUser } from '../auth/decorators';

@ApiTags('Notifications')
@ApiBearerAuth('JWT')
@Controller('notifications')
export class NotificationsController {
  constructor(
    private readonly notificationsService: NotificationsService,
  ) {}

  @Post('token')
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({ summary: 'Enregistrer un FCM token' })
  @ApiResponse({ status: 201, description: 'Token enregistré' })
  registerToken(
    @CurrentUser('id') userId: string,
    @Body('token') token: string,
    @Body('platform') platform: string,
  ) {
    return this.notificationsService.registerToken(userId, token, platform);
  }

  @Delete('token')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Supprimer un FCM token' })
  @ApiResponse({ status: 204, description: 'Token supprimé' })
  removeToken(@Body('token') token: string) {
    return this.notificationsService.removeToken(token);
  }
}
