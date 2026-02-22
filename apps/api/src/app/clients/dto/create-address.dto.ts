import { IsString, IsNumber, IsBoolean, IsOptional, MinLength } from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class CreateAddressDto {
  @ApiProperty({
    description: "Libellé de l'adresse (ex: Domicile, Bureau)",
    example: 'Domicile',
  })
  @IsString()
  @MinLength(2, { message: 'Le libellé doit contenir au moins 2 caractères' })
  label!: string;

  @ApiProperty({
    description: 'Rue et numéro',
    example: '12 rue de la Paix',
  })
  @IsString()
  @MinLength(3, { message: "L'adresse doit contenir au moins 3 caractères" })
  street!: string;

  @ApiProperty({
    description: 'Ville',
    example: 'Paris',
  })
  @IsString()
  @MinLength(2, { message: 'La ville doit contenir au moins 2 caractères' })
  city!: string;

  @ApiProperty({
    description: 'Code postal',
    example: '75002',
  })
  @IsString()
  @MinLength(4, { message: 'Le code postal doit contenir au moins 4 caractères' })
  postalCode!: string;

  @ApiPropertyOptional({
    description: 'Latitude GPS (auto-géocodée si non fournie)',
    example: 48.8698,
  })
  @IsOptional()
  @IsNumber({}, { message: 'La latitude doit être un nombre' })
  lat?: number;

  @ApiPropertyOptional({
    description: 'Longitude GPS (auto-géocodée si non fournie)',
    example: 2.3311,
  })
  @IsOptional()
  @IsNumber({}, { message: 'La longitude doit être un nombre' })
  lng?: number;

  @ApiPropertyOptional({
    description: 'Adresse par défaut',
    example: true,
    default: false,
  })
  @IsOptional()
  @IsBoolean()
  isDefault?: boolean;
}
