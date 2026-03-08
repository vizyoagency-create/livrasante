import { IsNumber, IsOptional, IsString, Min, Max, MinLength } from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';

export class SearchProductsQueryDto {
  @ApiProperty({ description: 'Latitude GPS', example: 43.6047 })
  @Type(() => Number)
  @IsNumber()
  @Min(-90)
  @Max(90)
  lat!: number;

  @ApiProperty({ description: 'Longitude GPS', example: 1.4442 })
  @Type(() => Number)
  @IsNumber()
  @Min(-180)
  @Max(180)
  lng!: number;

  @ApiPropertyOptional({
    description: 'Rayon de recherche en mètres (défaut: 5000)',
    example: 5000,
    default: 5000,
  })
  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(100)
  @Max(50000)
  radius?: number;

  @ApiProperty({
    description: 'Nom du produit à rechercher',
    example: 'Doliprane',
  })
  @IsString()
  @MinLength(2)
  productName!: string;
}
