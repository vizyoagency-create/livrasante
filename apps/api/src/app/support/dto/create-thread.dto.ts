import { IsEnum, IsOptional, IsString, IsInt, Min, MinLength } from 'class-validator';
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

  @ApiPropertyOptional({ description: 'URL du message vocal (S3 signed URL)' })
  @IsOptional()
  @IsString()
  audioUrl?: string;

  @ApiPropertyOptional({ description: 'Durée du message vocal en secondes' })
  @IsOptional()
  @IsInt()
  @Min(1)
  duration?: number;

  @ApiPropertyOptional({ description: 'Transcription du message vocal (Web Speech API)' })
  @IsOptional()
  @IsString()
  transcription?: string;
}
