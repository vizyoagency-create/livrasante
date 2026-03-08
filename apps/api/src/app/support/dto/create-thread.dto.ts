import { IsEnum, IsOptional, IsString, MinLength } from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { SupportCategory } from '@prisma/client';

export class CreateThreadDto {
  @ApiProperty({ enum: ['ORDER', 'DELIVERY', 'PAYMENT', 'ACCOUNT', 'OTHER'] })
  @IsEnum(SupportCategory)
  category!: SupportCategory;

  @ApiProperty({ description: 'Premier message de l\'utilisateur' })
  @IsString()
  @MinLength(1)
  initialMessage!: string;

  @ApiPropertyOptional({ description: 'ID de la commande liée (optionnel)' })
  @IsOptional()
  @IsString()
  orderId?: string;
}
