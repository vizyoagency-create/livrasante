import { IsString, Matches } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class SendOtpDto {
  @ApiProperty({
    description: 'Numéro de téléphone au format E.164',
    example: '+33612345678',
  })
  @IsString()
  @Matches(/^\+\d{10,15}$/, {
    message: 'Numéro de téléphone invalide (format E.164 requis, ex: +33612345678)',
  })
  phone!: string;
}
