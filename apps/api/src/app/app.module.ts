import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { ThrottlerModule, ThrottlerGuard } from '@nestjs/throttler';
import { APP_GUARD } from '@nestjs/core';
import { LoggerModule } from 'nestjs-pino';

import { AppController } from './app.controller';
import { AppService } from './app.service';
import { PrismaModule } from './prisma';
import { VizgoAuthModule } from './vizyo-auth';
import { AuthModule } from './auth/auth.module';
import { JwtAuthGuard, RolesGuard } from './auth/guards';
import { UsersModule } from './users/users.module';
import { PharmaciesModule } from './pharmacies/pharmacies.module';
import { DriversModule } from './drivers/drivers.module';
import { OrdersModule } from './orders/orders.module';
import { ProductsModule } from './products/products.module';
import { ChatModule } from './chat/chat.module';
import { NotificationsModule } from './notifications/notifications.module';
import { UploadModule } from './upload/upload.module';
import { AdminModule } from './admin/admin.module';
import { ClientsModule } from './clients/clients.module';
import { PaymentsModule } from './payments/payments.module';
import { GeocodingModule } from './geocoding';
import { RedisModule } from './redis';
import { SmsModule } from './sms';
import { OtpModule } from './otp';

@Module({
  imports: [
    // Configuration — .env chargé globalement
    ConfigModule.forRoot({
      isGlobal: true,
      envFilePath: ['.env.local', '.env'],
    }),

    // Logging structuré — Pino
    LoggerModule.forRoot({
      pinoHttp: {
        transport:
          process.env['NODE_ENV'] !== 'production'
            ? { target: 'pino-pretty', options: { colorize: true } }
            : undefined,
        level: process.env['NODE_ENV'] !== 'production' ? 'debug' : 'info',
        autoLogging: true,
      },
    }),

    // Rate limiting global — 60 requêtes par minute par IP
    ThrottlerModule.forRoot([
      {
        ttl: 60000,
        limit: 60,
      },
    ]),

    // Base de données
    PrismaModule,

    // Redis (global)
    RedisModule,

    // Géocodage (API adresse.data.gouv.fr)
    GeocodingModule,

    // SMS & OTP
    SmsModule,
    OtpModule,

    // Authentification Vizyo Auth (Global) + Phone OTP
    VizgoAuthModule,
    AuthModule,

    // Modules métier
    UsersModule,
    ClientsModule,
    PharmaciesModule,
    DriversModule,
    OrdersModule,
    ProductsModule,
    ChatModule,
    NotificationsModule,
    UploadModule,
    PaymentsModule,
    AdminModule,
  ],
  controllers: [AppController],
  providers: [
    AppService,
    // Rate limiting appliqué globalement
    {
      provide: APP_GUARD,
      useClass: ThrottlerGuard,
    },
    // Auth guard appliqué globalement — toutes les routes sont protégées sauf @Public()
    {
      provide: APP_GUARD,
      useClass: JwtAuthGuard,
    },
    // Roles guard appliqué globalement — vérifie @Roles() si présent
    {
      provide: APP_GUARD,
      useClass: RolesGuard,
    },
  ],
})
export class AppModule {}
