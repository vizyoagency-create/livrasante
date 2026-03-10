import {
  Controller,
  Post,
  UploadedFile,
  UseInterceptors,
  ParseFilePipe,
  MaxFileSizeValidator,
  HttpCode,
  HttpStatus,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import {
  ApiTags,
  ApiOperation,
  ApiResponse,
  ApiBearerAuth,
  ApiConsumes,
  ApiBody,
} from '@nestjs/swagger';
import { UploadService, UploadCategory } from './upload.service';
import { CurrentUser } from '../auth/decorators';

// Schéma Swagger commun pour l'upload
const uploadSchema = {
  schema: {
    type: 'object' as const,
    properties: {
      file: {
        type: 'string',
        format: 'binary',
        description: 'Fichier à uploader (JPEG, PNG ou PDF)',
      },
    },
    required: ['file'],
  },
};

// Réponse Swagger commune
const uploadResponseSchema = {
  schema: {
    type: 'object' as const,
    properties: {
      key: { type: 'string', example: 'ordonnance/user123/1708531200-uuid.jpg' },
      url: { type: 'string', example: 'https://...' },
      category: { type: 'string', example: 'ordonnance' },
      originalName: { type: 'string', example: 'ordonnance.jpg' },
      mimeType: { type: 'string', example: 'image/jpeg' },
      size: { type: 'number', example: 245760 },
    },
  },
};

@ApiTags('Upload')
@ApiBearerAuth('JWT')
@Controller('upload')
export class UploadController {
  constructor(private readonly uploadService: UploadService) {}

  @Post('ordonnance')
  @HttpCode(HttpStatus.CREATED)
  @UseInterceptors(FileInterceptor('file'))
  @ApiConsumes('multipart/form-data')
  @ApiOperation({
    summary: 'Upload ordonnance',
    description: 'Upload une ordonnance médicale (image ou PDF, max 10 MB)',
  })
  @ApiBody(uploadSchema)
  @ApiResponse({ status: 201, description: 'Ordonnance uploadée', ...uploadResponseSchema })
  @ApiResponse({ status: 400, description: 'Fichier invalide (type MIME ou taille)' })
  @ApiResponse({ status: 401, description: 'Non authentifié' })
  uploadOrdonnance(
    @UploadedFile() file: Express.Multer.File,
    @CurrentUser('id') userId: string,
  ) {
    return this.uploadService.upload(file, 'ordonnance', userId);
  }

  @Post('carte-vitale')
  @HttpCode(HttpStatus.CREATED)
  @UseInterceptors(FileInterceptor('file'))
  @ApiConsumes('multipart/form-data')
  @ApiOperation({
    summary: 'Upload carte vitale',
    description: 'Upload une carte vitale (image ou PDF, max 5 MB)',
  })
  @ApiBody(uploadSchema)
  @ApiResponse({ status: 201, description: 'Carte vitale uploadée', ...uploadResponseSchema })
  @ApiResponse({ status: 400, description: 'Fichier invalide' })
  @ApiResponse({ status: 401, description: 'Non authentifié' })
  uploadCarteVitale(
    @UploadedFile() file: Express.Multer.File,
    @CurrentUser('id') userId: string,
  ) {
    return this.uploadService.upload(file, 'carte-vitale', userId);
  }

  @Post('mutuelle')
  @HttpCode(HttpStatus.CREATED)
  @UseInterceptors(FileInterceptor('file'))
  @ApiConsumes('multipart/form-data')
  @ApiOperation({
    summary: 'Upload mutuelle',
    description: 'Upload une attestation mutuelle (image ou PDF, max 5 MB)',
  })
  @ApiBody(uploadSchema)
  @ApiResponse({ status: 201, description: 'Mutuelle uploadée', ...uploadResponseSchema })
  @ApiResponse({ status: 400, description: 'Fichier invalide' })
  @ApiResponse({ status: 401, description: 'Non authentifié' })
  uploadMutuelle(
    @UploadedFile() file: Express.Multer.File,
    @CurrentUser('id') userId: string,
  ) {
    return this.uploadService.upload(file, 'mutuelle', userId);
  }

  @Post('driver-id')
  @HttpCode(HttpStatus.CREATED)
  @UseInterceptors(FileInterceptor('file'))
  @ApiConsumes('multipart/form-data')
  @ApiOperation({
    summary: "Upload pièce d'identité livreur",
    description:
      "Upload une pièce d'identité pour le KYC livreur (CNI ou passeport, image ou PDF, max 10 MB)",
  })
  @ApiBody(uploadSchema)
  @ApiResponse({ status: 201, description: "Pièce d'identité uploadée", ...uploadResponseSchema })
  @ApiResponse({ status: 400, description: 'Fichier invalide' })
  @ApiResponse({ status: 401, description: 'Non authentifié' })
  uploadDriverId(
    @UploadedFile() file: Express.Multer.File,
    @CurrentUser('id') userId: string,
  ) {
    return this.uploadService.upload(file, 'driver-id', userId);
  }

  @Post('driver-kbis')
  @HttpCode(HttpStatus.CREATED)
  @UseInterceptors(FileInterceptor('file'))
  @ApiConsumes('multipart/form-data')
  @ApiOperation({
    summary: 'Upload Kbis livreur',
    description:
      'Upload un extrait Kbis / attestation auto-entrepreneur pour le KYC livreur (image ou PDF, max 10 MB)',
  })
  @ApiBody(uploadSchema)
  @ApiResponse({ status: 201, description: 'Kbis uploadé', ...uploadResponseSchema })
  @ApiResponse({ status: 400, description: 'Fichier invalide' })
  @ApiResponse({ status: 401, description: 'Non authentifié' })
  uploadDriverKbis(
    @UploadedFile() file: Express.Multer.File,
    @CurrentUser('id') userId: string,
  ) {
    return this.uploadService.upload(file, 'driver-kbis', userId);
  }

  @Post('driver-vehicle')
  @HttpCode(HttpStatus.CREATED)
  @UseInterceptors(FileInterceptor('file'))
  @ApiConsumes('multipart/form-data')
  @ApiOperation({
    summary: 'Upload photo véhicule livreur',
    description:
      'Upload une photo du véhicule du livreur (image uniquement, max 5 MB)',
  })
  @ApiBody(uploadSchema)
  @ApiResponse({ status: 201, description: 'Photo véhicule uploadée', ...uploadResponseSchema })
  @ApiResponse({ status: 400, description: 'Fichier invalide' })
  @ApiResponse({ status: 401, description: 'Non authentifié' })
  uploadDriverVehicle(
    @UploadedFile() file: Express.Multer.File,
    @CurrentUser('id') userId: string,
  ) {
    return this.uploadService.upload(file, 'driver-vehicle', userId);
  }

  @Post('document-kyc')
  @HttpCode(HttpStatus.CREATED)
  @UseInterceptors(FileInterceptor('file'))
  @ApiConsumes('multipart/form-data')
  @ApiOperation({
    summary: 'Upload document KYC',
    description:
      "Upload un document KYC livreur : pièce d'identité, Kbis, licence pharmacie (image ou PDF, max 10 MB)",
  })
  @ApiBody(uploadSchema)
  @ApiResponse({ status: 201, description: 'Document KYC uploadé', ...uploadResponseSchema })
  @ApiResponse({ status: 400, description: 'Fichier invalide' })
  @ApiResponse({ status: 401, description: 'Non authentifié' })
  uploadDocumentKyc(
    @UploadedFile() file: Express.Multer.File,
    @CurrentUser('id') userId: string,
  ) {
    return this.uploadService.upload(file, 'document-kyc', userId);
  }

  @Post('product-image')
  @HttpCode(HttpStatus.CREATED)
  @UseInterceptors(FileInterceptor('file'))
  @ApiConsumes('multipart/form-data')
  @ApiOperation({
    summary: 'Upload image produit',
    description:
      'Upload une image produit pour le catalogue pharmacie (image uniquement, max 5 MB)',
  })
  @ApiBody(uploadSchema)
  @ApiResponse({ status: 201, description: 'Image produit uploadée', ...uploadResponseSchema })
  @ApiResponse({ status: 400, description: 'Fichier invalide' })
  @ApiResponse({ status: 401, description: 'Non authentifié' })
  uploadProductImage(
    @UploadedFile() file: Express.Multer.File,
    @CurrentUser('id') userId: string,
  ) {
    return this.uploadService.upload(file, 'product-image', userId);
  }

  @Post('delivery-confirmation')
  @HttpCode(HttpStatus.CREATED)
  @UseInterceptors(FileInterceptor('file'))
  @ApiConsumes('multipart/form-data')
  @ApiOperation({
    summary: 'Upload photo de confirmation de livraison',
    description:
      'Upload une photo de confirmation de livraison (image uniquement, max 10 MB)',
  })
  @ApiBody(uploadSchema)
  @ApiResponse({ status: 201, description: 'Photo uploadée', ...uploadResponseSchema })
  @ApiResponse({ status: 400, description: 'Fichier invalide' })
  @ApiResponse({ status: 401, description: 'Non authentifié' })
  uploadDeliveryConfirmation(
    @UploadedFile() file: Express.Multer.File,
    @CurrentUser('id') userId: string,
  ) {
    return this.uploadService.upload(file, 'delivery-confirmation', userId);
  }

  @Post('profile-picture')
  @HttpCode(HttpStatus.CREATED)
  @UseInterceptors(FileInterceptor('file'))
  @ApiConsumes('multipart/form-data')
  @ApiOperation({
    summary: 'Upload photo de profil',
    description:
      'Upload une photo de profil utilisateur (JPEG ou PNG, max 3 MB)',
  })
  @ApiBody(uploadSchema)
  @ApiResponse({ status: 201, description: 'Photo de profil uploadée', ...uploadResponseSchema })
  @ApiResponse({ status: 400, description: 'Fichier invalide' })
  @ApiResponse({ status: 401, description: 'Non authentifié' })
  uploadProfilePicture(
    @UploadedFile() file: Express.Multer.File,
    @CurrentUser('id') userId: string,
  ) {
    return this.uploadService.upload(file, 'profile-picture', userId);
  }

  @Post('support-audio')
  @HttpCode(HttpStatus.CREATED)
  @UseInterceptors(FileInterceptor('file'))
  @ApiConsumes('multipart/form-data')
  @ApiOperation({
    summary: 'Upload message vocal support',
    description:
      'Upload un message vocal pour le chat support (audio, max 5 MB)',
  })
  @ApiBody(uploadSchema)
  @ApiResponse({ status: 201, description: 'Message vocal uploadé', ...uploadResponseSchema })
  @ApiResponse({ status: 400, description: 'Fichier invalide' })
  @ApiResponse({ status: 401, description: 'Non authentifié' })
  uploadSupportAudio(
    @UploadedFile() file: Express.Multer.File,
    @CurrentUser('id') userId: string,
  ) {
    return this.uploadService.upload(file, 'support-audio', userId);
  }

  @Post('pharmacy-cover')
  @HttpCode(HttpStatus.CREATED)
  @UseInterceptors(FileInterceptor('file'))
  @ApiConsumes('multipart/form-data')
  @ApiOperation({
    summary: 'Upload photo de couverture pharmacie',
    description:
      'Upload une photo de couverture pour la vitrine pharmacie (image uniquement, max 5 MB)',
  })
  @ApiBody(uploadSchema)
  @ApiResponse({ status: 201, description: 'Photo de couverture uploadée', ...uploadResponseSchema })
  @ApiResponse({ status: 400, description: 'Fichier invalide' })
  @ApiResponse({ status: 401, description: 'Non authentifié' })
  uploadPharmacyCover(
    @UploadedFile() file: Express.Multer.File,
    @CurrentUser('id') userId: string,
  ) {
    return this.uploadService.upload(file, 'pharmacy-cover', userId);
  }
}
