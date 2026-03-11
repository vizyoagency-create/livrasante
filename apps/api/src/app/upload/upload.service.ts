import {
  Injectable,
  Logger,
  BadRequestException,
  InternalServerErrorException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import {
  S3Client,
  PutObjectCommand,
  DeleteObjectCommand,
  HeadBucketCommand,
  CreateBucketCommand,
} from '@aws-sdk/client-s3';
import { getSignedUrl } from '@aws-sdk/s3-request-presigner';
import { GetObjectCommand } from '@aws-sdk/client-s3';
import { randomUUID } from 'crypto';
import { extname } from 'path';

/**
 * Types d'upload supportés — chaque type correspond à un sous-dossier dans le bucket S3
 */
export type UploadCategory =
  | 'ordonnance'
  | 'carte-vitale'
  | 'mutuelle'
  | 'document-kyc'
  | 'driver-id'
  | 'driver-kbis'
  | 'driver-vehicle'
  | 'product-image'
  | 'delivery-confirmation'
  | 'profile-picture'
  | 'support-audio'
  | 'pharmacy-cover';

/**
 * Types MIME autorisés
 */
const ALLOWED_MIME_TYPES = [
  'image/jpeg',
  'image/png',
  'application/pdf',
  'audio/webm',
  'audio/ogg',
  'audio/mp4',
  'audio/mpeg',
];

/**
 * Taille maximale par catégorie (en octets)
 */
const MAX_FILE_SIZE: Record<UploadCategory, number> = {
  'ordonnance': 10 * 1024 * 1024,    // 10 MB
  'carte-vitale': 5 * 1024 * 1024,   // 5 MB
  'mutuelle': 5 * 1024 * 1024,       // 5 MB
  'document-kyc': 10 * 1024 * 1024,  // 10 MB
  'driver-id': 10 * 1024 * 1024,     // 10 MB
  'driver-kbis': 10 * 1024 * 1024,   // 10 MB
  'driver-vehicle': 5 * 1024 * 1024, // 5 MB
  'product-image': 5 * 1024 * 1024,  // 5 MB
  'delivery-confirmation': 10 * 1024 * 1024, // 10 MB
  'profile-picture': 3 * 1024 * 1024,       // 3 MB
  'support-audio': 5 * 1024 * 1024,        // 5 MB
  'pharmacy-cover': 10 * 1024 * 1024,     // 10 MB (cropped client-side to 1200x600)
};

/**
 * Durée de validité des signed URLs par catégorie (en secondes)
 */
const SIGNED_URL_EXPIRY: Record<UploadCategory, number> = {
  'ordonnance': 300,       // 5 min — documents de santé : accès restreint
  'carte-vitale': 300,     // 5 min
  'mutuelle': 300,         // 5 min
  'document-kyc': 600,     // 10 min
  'driver-id': 600,        // 10 min
  'driver-kbis': 600,      // 10 min
  'driver-vehicle': 3600,  // 1h
  'product-image': 3600,   // 1h — images publiques du catalogue
  'delivery-confirmation': 600, // 10 min
  'profile-picture': 3600,     // 1h — photo de profil utilisateur
  'support-audio': 3600,      // 1h — message vocal support
  'pharmacy-cover': 3600,    // 1h — photo de couverture pharmacie
};

export interface UploadResult {
  key: string;
  url: string;
  category: UploadCategory;
  originalName: string;
  mimeType: string;
  size: number;
}

@Injectable()
export class UploadService {
  private readonly logger = new Logger(UploadService.name);
  private readonly s3: S3Client;
  private readonly bucket: string;
  private readonly endpoint: string;

  constructor(private readonly configService: ConfigService) {
    this.endpoint = this.configService.get<string>(
      'S3_ENDPOINT',
      'http://localhost:9000',
    );
    this.bucket = this.configService.get<string>(
      'S3_BUCKET_NAME',
      'livrasante-uploads',
    );

    this.s3 = new S3Client({
      endpoint: this.endpoint,
      region: 'us-east-1', // MinIO requiert une région, même fictive
      credentials: {
        accessKeyId: this.configService.get<string>(
          'S3_ACCESS_KEY',
          'minioadmin',
        ),
        secretAccessKey: this.configService.get<string>(
          'S3_SECRET_KEY',
          'minioadmin',
        ),
      },
      forcePathStyle: true, // Requis pour MinIO
    });

    // Non-bloquant : tente de créer le bucket au démarrage, ignore l'erreur si S3 non dispo
    this.ensureBucket().catch(() => {
      /* will retry on first upload */
    });
  }

  /**
   * Upload un fichier vers S3/MinIO
   */
  async upload(
    file: Express.Multer.File,
    category: UploadCategory,
    userId: string,
  ): Promise<UploadResult> {
    // 1. Validation du type MIME
    if (!ALLOWED_MIME_TYPES.includes(file.mimetype)) {
      throw new BadRequestException(
        `Type de fichier non autorisé : ${file.mimetype}. Types acceptés : JPEG, PNG, PDF`,
      );
    }

    // 2. Validation de la taille
    const maxSize = MAX_FILE_SIZE[category];
    if (file.size > maxSize) {
      throw new BadRequestException(
        `Fichier trop volumineux (${(file.size / 1024 / 1024).toFixed(1)} MB). Maximum : ${maxSize / 1024 / 1024} MB`,
      );
    }

    // 3. Générer un nom de fichier sécurisé (UUID + timestamp)
    const timestamp = Date.now();
    const uuid = randomUUID();
    const ext = extname(file.originalname).toLowerCase() || this.getExtFromMime(file.mimetype);
    const key = `${category}/${userId}/${timestamp}-${uuid}${ext}`;

    // 4. Upload vers S3
    try {
      await this.s3.send(
        new PutObjectCommand({
          Bucket: this.bucket,
          Key: key,
          Body: file.buffer,
          ContentType: file.mimetype,
          Metadata: {
            'original-name': this.sanitizeMetadata(file.originalname),
            'uploaded-by': userId,
            'upload-category': category,
          },
        }),
      );

      this.logger.log(
        `File uploaded: ${key} (${file.originalname}, ${(file.size / 1024).toFixed(0)} KB)`,
      );

      // 5. Générer une signed URL
      const url = await this.getSignedUrl(key, category);

      return {
        key,
        url,
        category,
        originalName: file.originalname,
        mimeType: file.mimetype,
        size: file.size,
      };
    } catch (error) {
      this.logger.error(
        `Upload failed for ${key}`,
        error instanceof Error ? error.stack : String(error),
      );
      throw new InternalServerErrorException(
        "Erreur lors de l'upload du fichier",
      );
    }
  }

  /**
   * Génère une signed URL pour accéder à un fichier
   */
  async getSignedUrl(
    key: string,
    category?: UploadCategory,
  ): Promise<string> {
    const expiresIn = category
      ? SIGNED_URL_EXPIRY[category]
      : 3600;

    try {
      return await getSignedUrl(
        this.s3,
        new GetObjectCommand({
          Bucket: this.bucket,
          Key: key,
        }),
        { expiresIn },
      );
    } catch (error) {
      this.logger.error(
        `Failed to generate signed URL for ${key}`,
        error instanceof Error ? error.stack : String(error),
      );
      throw new InternalServerErrorException(
        'Erreur lors de la génération du lien de téléchargement',
      );
    }
  }

  /**
   * Supprime un fichier du stockage S3
   */
  async delete(key: string): Promise<void> {
    try {
      await this.s3.send(
        new DeleteObjectCommand({
          Bucket: this.bucket,
          Key: key,
        }),
      );
      this.logger.log(`File deleted: ${key}`);
    } catch (error) {
      this.logger.error(
        `Failed to delete ${key}`,
        error instanceof Error ? error.stack : String(error),
      );
    }
  }

  /**
   * Crée le bucket s'il n'existe pas (au démarrage)
   */
  private async ensureBucket(): Promise<void> {
    try {
      await this.s3.send(new HeadBucketCommand({ Bucket: this.bucket }));
      this.logger.log(`S3 bucket "${this.bucket}" ready`);
    } catch {
      try {
        await this.s3.send(new CreateBucketCommand({ Bucket: this.bucket }));
        this.logger.log(`S3 bucket "${this.bucket}" created`);
      } catch (createError) {
        this.logger.warn(
          `Could not create S3 bucket "${this.bucket}" — uploads will fail until S3 is available`,
        );
      }
    }
  }

  /**
   * Sanitize metadata values to ASCII-safe strings.
   * MinIO rejects S3 requests with non-ASCII metadata (SignatureDoesNotMatch).
   */
  private sanitizeMetadata(value: string): string {
    try {
      return encodeURIComponent(value);
    } catch {
      return value.replace(/[^\x20-\x7E]/g, '_');
    }
  }

  private getExtFromMime(mime: string): string {
    const map: Record<string, string> = {
      'image/jpeg': '.jpg',
      'image/png': '.png',
      'application/pdf': '.pdf',
      'audio/webm': '.webm',
      'audio/ogg': '.ogg',
      'audio/mp4': '.m4a',
      'audio/mpeg': '.mp3',
    };
    return map[mime] || '';
  }
}
