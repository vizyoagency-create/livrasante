import { ApiProperty } from '@nestjs/swagger';
import { IsBoolean } from 'class-validator';

export class UpdateAvailabilityDto {
  @ApiProperty({ description: 'Disponibilité du livreur', example: true })
  @IsBoolean()
  isAvailable!: boolean;
}
