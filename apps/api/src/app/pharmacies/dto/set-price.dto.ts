import {
  IsArray,
  ValidateNested,
  IsString,
  IsNumber,
  Min,
  ArrayMinSize,
} from 'class-validator';
import { Type } from 'class-transformer';
import { ApiProperty } from '@nestjs/swagger';

export class SetPriceItemDto {
  @ApiProperty({ description: "ID de l'article de commande" })
  @IsString()
  id!: string;

  @ApiProperty({ description: 'Nouveau prix unitaire', minimum: 0 })
  @IsNumber()
  @Min(0)
  unitPrice!: number;
}

export class SetPriceDto {
  @ApiProperty({
    description: 'Liste des articles avec leurs nouveaux prix',
    type: [SetPriceItemDto],
  })
  @IsArray()
  @ArrayMinSize(1)
  @ValidateNested({ each: true })
  @Type(() => SetPriceItemDto)
  items!: SetPriceItemDto[];
}
