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
import { ApiPropertyOptional } from '@nestjs/swagger';
import { PRODUCT_CATEGORIES } from './create-product.dto';

export class UpdateProductDto {
  @ApiPropertyOptional({ description: 'Nom du produit' })
  @IsOptional()
  @IsString()
  @MinLength(2)
  @MaxLength(200)
  name?: string;

  @ApiPropertyOptional({ description: 'Description du produit' })
  @IsOptional()
  @IsString()
  @MaxLength(1000)
  description?: string;

  @ApiPropertyOptional({
    description: 'Catégorie du produit',
    enum: PRODUCT_CATEGORIES,
  })
  @IsOptional()
  @IsString()
  @IsIn(PRODUCT_CATEGORIES)
  category?: string;

  @ApiPropertyOptional({ description: 'Prix TTC en euros' })
  @IsOptional()
  @IsNumber()
  @Min(0)
  price?: number;

  @ApiPropertyOptional({ description: 'URL de l\'image (clé S3)' })
  @IsOptional()
  @IsString()
  imageUrl?: string;

  @ApiPropertyOptional({ description: 'En stock' })
  @IsOptional()
  @IsBoolean()
  inStock?: boolean;
}
