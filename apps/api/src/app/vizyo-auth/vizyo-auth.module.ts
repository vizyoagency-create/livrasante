import { Global, Module } from '@nestjs/common';
import { HttpModule } from '@nestjs/axios';
import { ConfigModule } from '@nestjs/config';
import { VizgoAuthService } from './vizyo-auth.service';

@Global()
@Module({
  imports: [
    ConfigModule,
    HttpModule.register({
      timeout: 10000,
    }),
  ],
  providers: [VizgoAuthService],
  exports: [VizgoAuthService],
})
export class VizgoAuthModule {}
