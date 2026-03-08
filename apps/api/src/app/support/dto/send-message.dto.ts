import { IsString, MinLength } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class SendMessageDto {
  @ApiProperty({ description: 'Contenu du message' })
  @IsString()
  @MinLength(1)
  content!: string;
}
