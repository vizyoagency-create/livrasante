import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { UserRole } from '@prisma/client';
import {
  IsEmail,
  IsEnum,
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
}
