import { Controller } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { DriversService } from './drivers.service';

@ApiTags('Drivers')
@Controller('drivers')
export class DriversController {
  constructor(private readonly driversService: DriversService) {}

  // TODO: Phase 4 — GET /drivers/me, PATCH /drivers/me, availability, location, orders, earnings
}
