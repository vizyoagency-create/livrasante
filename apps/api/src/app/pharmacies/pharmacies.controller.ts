import { Controller } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { PharmaciesService } from './pharmacies.service';

@ApiTags('Pharmacies')
@Controller('pharmacies')
export class PharmaciesController {
  constructor(private readonly pharmaciesService: PharmaciesService) {}

  // TODO: Phase 2 — GET /pharmacies (géo), GET /pharmacies/:id, GET /pharmacies/:id/products
  // TODO: Phase 3 — GET /pharmacies/me, PATCH /pharmacies/me, orders, stats
}
