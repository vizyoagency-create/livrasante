import { Module } from '@nestjs/common';
import { PharmaciesController } from './pharmacies.controller';
import { PharmaciesService } from './pharmacies.service';
import { OrdersModule } from '../orders/orders.module';
import { UploadModule } from '../upload/upload.module';

@Module({
  imports: [OrdersModule, UploadModule],
  controllers: [PharmaciesController],
  providers: [PharmaciesService],
  exports: [PharmaciesService],
})
export class PharmaciesModule {}
