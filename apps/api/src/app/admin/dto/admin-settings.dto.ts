import { ApiProperty } from '@nestjs/swagger';
import { IsObject } from 'class-validator';

export class UpdateSettingsDto {
  @ApiProperty({ description: 'Settings key-value pairs to update' })
  @IsObject()
  settings!: Record<string, unknown>;
}
