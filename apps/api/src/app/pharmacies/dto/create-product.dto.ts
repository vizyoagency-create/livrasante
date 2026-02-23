import {
  IsString,
  IsNumber,
  IsOptional,
  IsBoolean,
  Min,
  MinLength,
  MaxLength,
  IsIn,
} from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export const PRODUCT_CATEGORIES = [
  'Parapharmacie',
  'Hygiène',
  'Bébé',
  'OTC',
  'Beauté',
  'Bien-être',
  'Matériel médical',
] as const;

export class CreateProductDto {
  @ApiProperty({ description: 'Nom du produit', example: 'Doliprane 1000mg' })
  @IsString()
  @MinLength(2)
  @MaxLength(200)
  name!: string;

  @ApiPropertyOptional({ description: 'Description du produit' })
  @IsOptional()
  @IsString()
  @MaxLength(1000)
  description?: string;

  @ApiProperty({
    description: 'Catégorie du produit',
    enum: PRODUCT_CATEGORIES,
    example: 'OTC',
  })
  @IsString()
  @IsIn(PRODUCT_CATEGORIES)
  category!: string;

  @ApiProperty({ description: 'Prix TTC en euros', example: 5.99 })
  @IsNumber()
  @Min(0)
  price!: number;

  @ApiPropertyOptional({ description: 'URL de l\'image (clé S3)' })
  @IsOptional()
  @IsString()
  imageUrl?: string;

  @ApiPropertyOptional({ description: 'En stock', default: true })
  @IsOptional()
  @IsBoolean()
  inStock?: boolean;
}
