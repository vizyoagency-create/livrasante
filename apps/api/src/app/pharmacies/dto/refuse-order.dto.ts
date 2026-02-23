import { IsString, MinLength, MaxLength } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class RefuseOrderDto {
  @ApiProperty({
    description: "Motif du refus (obligatoire pour la traçabilité réglementaire)",
    example: 'Ordonnance illisible ou expirée',
    minLength: 5,
    maxLength: 500,
  })
  @IsString()
  @MinLength(5)
  @MaxLength(500)
  reason!: string;
}
