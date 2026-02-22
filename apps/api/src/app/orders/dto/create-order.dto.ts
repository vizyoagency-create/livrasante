import {
  IsString,
  IsOptional,
  IsArray,
  ValidateNested,
  IsNumber,
  IsBoolean,
  Min,
} from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';

export class OrderItemDto {
  @ApiPropertyOptional({ description: 'ID du produit (si catalogue)', example: 'cld123' })
  @IsOptional()
  @IsString()
  productId?: string;

  @ApiProperty({ description: "Libellé de l'article", example: 'Doliprane 1000mg' })
  @IsString()
  label!: string;

  @ApiProperty({ description: 'Quantité', example: 2 })
  @IsNumber()
  @Min(1)
  quantity!: number;

  @ApiProperty({ description: 'Prix unitaire', example: 3.5 })
  @IsNumber()
  @Min(0)
  unitPrice!: number;

  @ApiPropertyOptional({ description: "Article sur ordonnance", default: false })
  @IsOptional()
  @IsBoolean()
  isOrdonnance?: boolean;
}

export class CreateOrderDto {
  @ApiProperty({ description: 'ID de la pharmacie', example: 'cld456' })
  @IsString()
  pharmacyId!: string;

  @ApiProperty({ description: "ID de l'adresse de livraison", example: 'cld789' })
  @IsString()
  addressId!: string;

  @ApiPropertyOptional({
    description: "URL de l'ordonnance (via endpoint upload)",
    example: 'ordonnance/user123/1708531200-uuid.jpg',
  })
  @IsOptional()
  @IsString()
  ordonnanceUrl?: string;

  @ApiPropertyOptional({
    description: 'Données du questionnaire de santé (JSON)',
  })
  @IsOptional()
  healthFormData?: Record<string, unknown>;

  @ApiPropertyOptional({
    description: 'Articles de la commande',
    type: [OrderItemDto],
  })
  @IsOptional()
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => OrderItemDto)
  items?: OrderItemDto[];
}
