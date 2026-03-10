import { ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsBoolean,
  IsNumber,
  IsOptional,
  IsString,
  Matches,
} from 'class-validator';

export class UpdatePharmacyProfileDto {
  @ApiPropertyOptional({ description: 'Nom de la pharmacie' })
  @IsOptional()
  @IsString()
  name?: string;

  @ApiPropertyOptional({ description: 'Adresse' })
  @IsOptional()
  @IsString()
  address?: string;

  @ApiPropertyOptional({ description: 'Ville' })
  @IsOptional()
  @IsString()
  city?: string;

  @ApiPropertyOptional({ description: 'Code postal' })
  @IsOptional()
  @IsString()
  @Matches(/^\d{5}$/, { message: 'Le code postal doit contenir 5 chiffres' })
  postalCode?: string;

  @ApiPropertyOptional({ description: 'Latitude GPS' })
  @IsOptional()
  @IsNumber()
  lat?: number;

  @ApiPropertyOptional({ description: 'Longitude GPS' })
  @IsOptional()
  @IsNumber()
  lng?: number;

  @ApiPropertyOptional({ description: 'Téléphone' })
  @IsOptional()
  @IsString()
  @Matches(/^[\d\s+()-]+$/, { message: 'Format de téléphone invalide' })
  phone?: string;

  @ApiPropertyOptional({ description: "Horaires d'ouverture (JSON)" })
  @IsOptional()
  openingHours?: Record<string, unknown>;

  @ApiPropertyOptional({ description: 'Statut en ligne (accepte les commandes)' })
  @IsOptional()
  @IsBoolean()
  isOnline?: boolean;

  @ApiPropertyOptional({ description: "URL du document de licence d'exploitation" })
  @IsOptional()
  @IsString()
  licenceUrl?: string;

  @ApiPropertyOptional({ description: 'Photo de couverture (clé S3, ou null pour supprimer)' })
  @IsOptional()
  coverImageUrl?: string | null;
}
