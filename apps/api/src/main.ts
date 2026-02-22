import { NestFactory } from '@nestjs/core';
import { ValidationPipe, VersioningType } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import { Logger } from 'nestjs-pino';

import { AppModule } from './app/app.module';
import { VizgoAuthExceptionFilter } from './common/filters/vizyo-auth-exception.filter';

async function bootstrap(): Promise<void> {
  const app = await NestFactory.create(AppModule, {
    bufferLogs: true,
    rawBody: true, // Nécessaire pour la vérification de signature Stripe webhook
  });

  // Logging structuré avec Pino
  app.useLogger(app.get(Logger));

  const configService = app.get(ConfigService);
  const port = configService.get<number>('API_PORT', 3000);
  const nodeEnv = configService.get<string>('NODE_ENV', 'development');

  // Préfixe global de l'API
  app.setGlobalPrefix('api');

  // Versioning (préparation future)
  app.enableVersioning({
    type: VersioningType.URI,
    defaultVersion: '1',
  });

  // Filter global pour les erreurs Vizyo Auth
  app.useGlobalFilters(new VizgoAuthExceptionFilter());

  // Validation globale avec class-validator
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true, // Supprime les propriétés non décorées
      forbidNonWhitelisted: true, // Retourne une erreur si propriétés inconnues
      transform: true, // Transforme automatiquement les payloads en instances de DTO
      transformOptions: {
        enableImplicitConversion: true,
      },
    }),
  );

  // CORS — origines autorisées par environnement
  const allowedOrigins =
    nodeEnv === 'production'
      ? [
          'https://app.livrasante.fr',
          'https://dashboard.livrasante.fr',
        ]
      : [
          'http://localhost:4200', // dashboard
          'http://localhost:4201', // mobile
          'http://localhost:8100', // ionic serve
        ];

  app.enableCors({
    origin: allowedOrigins,
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    credentials: true,
    allowedHeaders: ['Content-Type', 'Authorization'],
  });

  // Swagger / OpenAPI — documentation auto de l'API
  if (nodeEnv !== 'production') {
    const swaggerConfig = new DocumentBuilder()
      .setTitle('LivraSanté API')
      .setDescription(
        'API de la plateforme LivraSanté — Livraison de médicaments et parapharmacie',
      )
      .setVersion('1.0')
      .addBearerAuth(
        {
          type: 'http',
          scheme: 'bearer',
          bearerFormat: 'JWT',
          description: 'Entrez votre JWT token',
        },
        'JWT',
      )
      .addTag('Auth', 'Authentification et inscription')
      .addTag('Users', 'Gestion des utilisateurs')
      .addTag('Pharmacies', 'Gestion des pharmacies')
      .addTag('Drivers', 'Gestion des livreurs')
      .addTag('Orders', 'Gestion des commandes')
      .addTag('Products', 'Catalogue produits')
      .addTag('Upload', 'Upload de fichiers')
      .addTag('Admin', 'Administration')
      .build();

    const document = SwaggerModule.createDocument(app, swaggerConfig);
    SwaggerModule.setup('api/docs', app, document, {
      swaggerOptions: {
        persistAuthorization: true,
      },
    });
  }

  await app.listen(port);

  const logger = app.get(Logger);
  logger.log(
    `🚀 LivraSanté API running on http://localhost:${port}/api (${nodeEnv})`,
  );
  if (nodeEnv !== 'production') {
    logger.log(`📚 Swagger docs: http://localhost:${port}/api/docs`);
  }
}

bootstrap();
