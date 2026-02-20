import { Controller } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { UploadService } from './upload.service';

@ApiTags('Upload')
@Controller('upload')
export class UploadController {
  constructor(private readonly uploadService: UploadService) {}

  // TODO: Phase 1.5 — POST /upload/ordonnance, carte-vitale, mutuelle, document-kyc, product-image
}
