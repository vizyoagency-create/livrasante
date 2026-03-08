import { IsString, IsOptional, IsIn, Matches, MinLength } from 'class-validator';
import { ApiPropertyOptional } from '@nestjs/swagger';

export class UpdateClientProfileDto {
  @ApiPropertyOptional({
    description: 'Prénom du client',
    example: 'Marie',
  })
  @IsOptional()
  @IsString()
  @MinLength(2, { message: 'Le prénom doit contenir au moins 2 caractères' })
  firstName?: string;

  @ApiPropertyOptional({
    description: 'Nom de famille du client',
    example: 'Dupont',
  })
  @IsOptional()
  @IsString()
  @MinLength(2, { message: 'Le nom doit contenir au moins 2 caractères' })
  lastName?: string;

  @ApiPropertyOptional({
    description: 'Numéro de téléphone',
    example: '+33612345678',
  })
  @IsOptional()
  @IsString()
  @Matches(/^[\d\s+()-]+$/, { message: 'Format de téléphone invalide' })
  phone?: string;

  @ApiPropertyOptional({
    description: 'URL de la carte vitale (via endpoint upload)',
    example: 'carte-vitale/user123/1708531200-uuid.jpg',
  })
  @IsOptional()
  @IsString()
  carteVitaleUrl?: string;

  @ApiPropertyOptional({
    description: 'URL de la mutuelle (via endpoint upload)',
    example: 'mutuelle/user123/1708531200-uuid.pdf',
  })
  @IsOptional()
  @IsString()
  mutuelleUrl?: string;

  @ApiPropertyOptional({
    description: 'Genre du client',
    enum: ['MALE', 'FEMALE', 'OTHER'],
    example: 'FEMALE',
  })
  @IsOptional()
  @IsString()
  @IsIn(['MALE', 'FEMALE', 'OTHER'], { message: 'Genre invalide' })
  gender?: string;

  @ApiPropertyOptional({
    description: 'URL de la photo de profil (via endpoint upload)',
    example: 'profile-picture/user123/1708531200-uuid.jpg',
  })
  @IsOptional()
  @IsString()
  profilePictureUrl?: string;
}
