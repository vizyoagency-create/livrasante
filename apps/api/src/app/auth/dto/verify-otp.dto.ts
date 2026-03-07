import { IsString, Length, Matches } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class VerifyOtpDto {
  @ApiProperty({
    description: 'Numéro de téléphone au format E.164',
    example: '+33612345678',
  })
  @IsString()
  @Matches(/^\+\d{10,15}$/, {
    message: 'Numéro de téléphone invalide (format E.164 requis)',
  })
  phone!: string;

  @ApiProperty({
    description: 'Code OTP à 4 chiffres',
    example: '1234',
  })
  @IsString()
  @Length(4, 4, { message: 'Le code doit contenir exactement 4 chiffres' })
  @Matches(/^\d{4}$/, { message: 'Le code doit contenir uniquement des chiffres' })
  code!: string;
}
