import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { UserRole } from '@prisma/client';
import {
  IsEmail,
  IsEnum,
  IsNumber,
  IsOptional,
  IsString,
  Matches,
  MinLength,
} from 'class-validator';

export class RegisterDto {
  @ApiProperty({
    description: "Email de l'utilisateur",
    example: 'test-new@example.com',
  })
  @IsEmail({}, { message: 'Email invalide' })
  email!: string;

  @ApiProperty({
    description: 'Mot de passe (minimum 12 caractères)',
    example: 'MonMotDePasse123!',
    minLength: 12,
  })
  @IsString()
  @MinLength(12, {
    message: 'Le mot de passe doit contenir au moins 12 caractères',
  })
  password!: string;

  @ApiProperty({
    description: "Nom d'affichage (minimum 2 caractères)",
    example: 'Marie Dupont',
    minLength: 2,
  })
  @IsString()
  @MinLength(2, {
    message: "Le nom d'affichage doit contenir au moins 2 caractères",
  })
  displayName!: string;

  @ApiProperty({
    description: "Rôle de l'utilisateur",
    enum: UserRole,
    example: UserRole.CLIENT,
  })
  @IsEnum(UserRole, { message: 'Rôle invalide' })
  role!: UserRole;

  @ApiPropertyOptional({
    description: 'Prénom',
    example: 'Marie',
  })
  @IsOptional()
  @IsString()
  firstName?: string;

  @ApiPropertyOptional({
    description: 'Nom de famille',
    example: 'Dupont',
  })
  @IsOptional()
  @IsString()
  lastName?: string;

  @ApiPropertyOptional({
    description: 'Numéro de téléphone',
    example: '+33612345678',
  })
  @IsOptional()
  @IsString()
  @Matches(/^[\d\s+()-]+$/, {
    message: 'Format de téléphone invalide',
  })
  phone?: string;

  /* ── Pharmacy-specific fields (required when role === PHARMACY) ── */

  @ApiPropertyOptional({
    description: 'Nom de la pharmacie (requis si role = PHARMACY)',
    example: 'Pharmacie du Centre',
  })
  @IsOptional()
  @IsString()
  pharmacyName?: string;

  @ApiPropertyOptional({
    description: 'Numéro SIRET (14 chiffres, requis si role = PHARMACY)',
    example: '12345678901234',
  })
  @IsOptional()
  @IsString()
  @Matches(/^\d{14}$/, { message: 'Le SIRET doit contenir exactement 14 chiffres' })
  siret?: string;

  @ApiPropertyOptional({
    description: 'Adresse de la pharmacie',
    example: '12 Rue de la Santé',
  })
  @IsOptional()
  @IsString()
  pharmacyAddress?: string;

  @ApiPropertyOptional({
    description: 'Ville',
    example: 'Paris',
  })
  @IsOptional()
  @IsString()
  pharmacyCity?: string;

  @ApiPropertyOptional({
    description: 'Code postal',
    example: '75013',
  })
  @IsOptional()
  @IsString()
  @Matches(/^\d{5}$/, { message: 'Le code postal doit contenir 5 chiffres' })
  pharmacyPostalCode?: string;

  @ApiPropertyOptional({
    description: 'Latitude GPS',
    example: 48.8698,
  })
  @IsOptional()
  @IsNumber()
  lat?: number;

  @ApiPropertyOptional({
    description: 'Longitude GPS',
    example: 2.3311,
  })
  @IsOptional()
  @IsNumber()
  lng?: number;

  @ApiPropertyOptional({
    description: "URL du document de licence d'exploitation",
  })
  @IsOptional()
  @IsString()
  licenceUrl?: string;

  @ApiPropertyOptional({
    description: "Horaires d'ouverture (JSON par jour)",
    example: {
      monday: { open: '09:00', close: '19:00' },
      tuesday: { open: '09:00', close: '19:00' },
    },
  })
  @IsOptional()
  openingHours?: Record<string, unknown>;
}
