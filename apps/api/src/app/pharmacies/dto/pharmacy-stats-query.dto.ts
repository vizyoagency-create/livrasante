import { IsOptional, IsIn } from 'class-validator';
import { ApiPropertyOptional } from '@nestjs/swagger';

export class PharmacyStatsQueryDto {
  @ApiPropertyOptional({
    description: 'Période de statistiques',
    enum: ['day', 'week', 'month'],
    default: 'week',
  })
  @IsOptional()
  @IsIn(['day', 'week', 'month'])
  period?: string;
}
