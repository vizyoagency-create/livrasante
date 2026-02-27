import { Module } from '@nestjs/common';
import { PassportModule } from '@nestjs/passport';
import { AuthController } from './auth.controller';
import { AuthService } from './auth.service';
import { JwtStrategy } from './strategies';
import { JwtAuthGuard } from './guards';
import { UsersModule } from '../users/users.module';
import { ClientsModule } from '../clients/clients.module';
import { PharmaciesModule } from '../pharmacies/pharmacies.module';
import { DriversModule } from '../drivers/drivers.module';

@Module({
  imports: [
    PassportModule.register({ defaultStrategy: 'jwt' }),
    UsersModule,
    ClientsModule,
    PharmaciesModule,
    DriversModule,
  ],
  controllers: [AuthController],
  providers: [AuthService, JwtStrategy, JwtAuthGuard],
  exports: [AuthService, JwtAuthGuard],
})
export class AuthModule {}
