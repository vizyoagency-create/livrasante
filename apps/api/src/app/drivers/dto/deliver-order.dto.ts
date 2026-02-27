import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsOptional, IsString } from 'class-validator';

export class DeliverOrderDto {
  @ApiPropertyOptional({
    description: 'Clé S3 de la photo de confirmation de livraison',
    example: 'delivery-confirmation/user123/1708531200-uuid.jpg',
  })
  @IsOptional()
  @IsString()
  confirmationPhotoUrl?: string;
}
