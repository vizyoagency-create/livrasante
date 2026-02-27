import { ApiPropertyOptional } from '@nestjs/swagger';
import { VehicleType } from '@prisma/client';
import { IsEnum, IsOptional, IsString } from 'class-validator';

export class UpdateDriverDto {
  @ApiPropertyOptional({
    description: "URL du document d'identité (clé S3)",
    example: 'document-kyc/user123/1708531200-uuid.jpg',
  })
  @IsOptional()
  @IsString()
  idDocUrl?: string;

  @ApiPropertyOptional({
    description: 'URL du Kbis (clé S3)',
    example: 'document-kyc/user123/1708531200-uuid.pdf',
  })
  @IsOptional()
  @IsString()
  kbisUrl?: string;

  @ApiPropertyOptional({
    description: 'RIB/IBAN du livreur',
    example: 'FR7630006000011234567890189',
  })
  @IsOptional()
  @IsString()
  ribIban?: string;

  @ApiPropertyOptional({
    description: 'Type de véhicule',
    enum: VehicleType,
    example: VehicleType.BICYCLE,
  })
  @IsOptional()
  @IsEnum(VehicleType, { message: 'Type de véhicule invalide' })
  vehicleType?: VehicleType;

  @ApiPropertyOptional({
    description: 'URL de la photo du véhicule (clé S3)',
  })
  @IsOptional()
  @IsString()
  vehiclePhoto?: string;
}
