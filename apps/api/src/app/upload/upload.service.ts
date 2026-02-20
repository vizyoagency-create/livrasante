import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';

@Injectable()
export class UploadService {
  private readonly logger = new Logger(UploadService.name);

  constructor(private readonly configService: ConfigService) {}

  // TODO: Phase 1.5 — Upload vers S3/MinIO
  // TODO: Validation MIME (JPEG, PNG, PDF uniquement), max 10MB
  // TODO: Renommage sécurisé (UUID + timestamp)
  // TODO: Signed URLs avec expiration configurable

  getStorageEndpoint(): string {
    return this.configService.get<string>('S3_ENDPOINT', 'http://localhost:9000');
  }
}
