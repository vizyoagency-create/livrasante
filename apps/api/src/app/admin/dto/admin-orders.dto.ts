import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsEnum, IsOptional, IsString, MinLength } from 'class-validator';
import { OrderStatus } from '@prisma/client';
import { PaginationQueryDto } from './admin-query.dto';

export class AdminOrdersQueryDto extends PaginationQueryDto {
  @ApiPropertyOptional({ enum: OrderStatus })
  @IsOptional()
  @IsEnum(OrderStatus)
  status?: OrderStatus;

  @ApiPropertyOptional({ description: 'Filter from date (ISO string)' })
  @IsOptional()
  @IsString()
  dateFrom?: string;

  @ApiPropertyOptional({ description: 'Filter to date (ISO string)' })
  @IsOptional()
  @IsString()
  dateTo?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  pharmacyId?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  driverId?: string;
}

export class ForceStatusDto {
  @ApiProperty({ enum: OrderStatus })
  @IsEnum(OrderStatus)
  status!: OrderStatus;

  @ApiProperty({ description: 'Reason for forced status change', minLength: 5 })
  @IsString()
  @MinLength(5)
  reason!: string;
}

export class ReassignDriverDto {
  @ApiProperty({ description: 'New driver ID' })
  @IsString()
  driverId!: string;
}

export class AddNoteDto {
  @ApiProperty({ description: 'Note content', minLength: 1 })
  @IsString()
  @MinLength(1)
  content!: string;
}
