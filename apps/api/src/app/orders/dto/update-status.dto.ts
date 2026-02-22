import { IsEnum, IsOptional, IsString } from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { OrderStatus } from '@prisma/client';

export class UpdateOrderStatusDto {
  @ApiProperty({
    enum: OrderStatus,
    description: 'Nouveau statut de la commande',
    example: 'ACCEPTED',
  })
  @IsEnum(OrderStatus, { message: 'Statut invalide' })
  status!: OrderStatus;

  @ApiPropertyOptional({
    description: 'ID du livreur (requis pour DRIVER_ASSIGNED)',
    example: 'clxxx...',
  })
  @IsOptional()
  @IsString()
  driverId?: string;

  @ApiPropertyOptional({
    description: 'Raison du refus (pour REFUSED)',
    example: 'Produit en rupture de stock',
  })
  @IsOptional()
  @IsString()
  refusalReason?: string;
}
