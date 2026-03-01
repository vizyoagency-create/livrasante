import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsOptional, IsString } from 'class-validator';
import { PaginationQueryDto } from './admin-query.dto';

export class AdminPaymentsQueryDto extends PaginationQueryDto {
  @ApiPropertyOptional({ description: 'Period filter: day, week, month' })
  @IsOptional()
  @IsString()
  period?: string;
}
