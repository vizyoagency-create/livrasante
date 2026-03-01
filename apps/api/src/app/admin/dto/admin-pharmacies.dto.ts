import { ApiPropertyOptional, ApiProperty } from '@nestjs/swagger';
import { IsOptional, IsString, MinLength } from 'class-validator';
import { PaginationQueryDto } from './admin-query.dto';

export class AdminPharmaciesQueryDto extends PaginationQueryDto {
  @ApiPropertyOptional({ description: 'Filter by status: validated, pending, blocked' })
  @IsOptional()
  @IsString()
  status?: string;

  @ApiPropertyOptional({ description: 'Filter by city' })
  @IsOptional()
  @IsString()
  city?: string;

  @ApiPropertyOptional({ description: 'Search by name or SIRET' })
  @IsOptional()
  @IsString()
  search?: string;
}

export class RejectPharmacyDto {
  @ApiProperty({ description: 'Rejection reason', minLength: 5 })
  @IsString()
  @MinLength(5)
  reason!: string;
}
