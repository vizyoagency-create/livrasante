import { ApiPropertyOptional, ApiProperty } from '@nestjs/swagger';
import { IsOptional, IsString, MinLength } from 'class-validator';
import { PaginationQueryDto } from './admin-query.dto';

export class AdminDriversQueryDto extends PaginationQueryDto {
  @ApiPropertyOptional({ description: 'Filter by status: validated, pending, blocked' })
  @IsOptional()
  @IsString()
  status?: string;

  @ApiPropertyOptional({ description: 'Filter by vehicle type: BICYCLE, SCOOTER, CAR' })
  @IsOptional()
  @IsString()
  vehicleType?: string;

  @ApiPropertyOptional({ description: 'Search by name' })
  @IsOptional()
  @IsString()
  search?: string;
}

export class RejectDriverDto {
  @ApiProperty({ description: 'Rejection reason', minLength: 5 })
  @IsString()
  @MinLength(5)
  reason!: string;

  @ApiPropertyOptional({ description: 'Which document was rejected (idDoc, kbis, vehicle)' })
  @IsOptional()
  @IsString()
  document?: string;
}
