import { IsEmail, IsString, MinLength } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class LoginDto {
  @ApiProperty({
    description: "Email de l'utilisateur",
    example: 'admin@livrasante.fr',
  })
  @IsEmail({}, { message: 'Email invalide' })
  email!: string;

  @ApiProperty({
    description: 'Mot de passe',
    example: 'AdminAdmin123!',
    minLength: 4,
  })
  @IsString()
  @MinLength(4)
  password!: string;
}
