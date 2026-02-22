import {
  Controller,
  Post,
  Body,
  Param,
  HttpCode,
  HttpStatus,
  RawBodyRequest,
  Req,
  Headers,
} from '@nestjs/common';
import {
  ApiTags,
  ApiOperation,
  ApiResponse,
  ApiBearerAuth,
  ApiParam,
} from '@nestjs/swagger';
import { Request } from 'express';
import { PaymentsService } from './payments.service';
import { CurrentUser } from '../auth/decorators';
import { Public } from '../auth/decorators';

@ApiTags('Payments')
@Controller('payments')
export class PaymentsController {
  constructor(private readonly paymentsService: PaymentsService) {}

  @Post('create-intent')
  @ApiBearerAuth('JWT')
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({ summary: 'Créer un PaymentIntent Stripe' })
  @ApiResponse({ status: 201, description: 'PaymentIntent créé' })
  createIntent(
    @CurrentUser('id') userId: string,
    @Body('orderId') orderId: string,
  ) {
    return this.paymentsService.createPaymentIntent(userId, orderId);
  }

  @Post('confirm')
  @ApiBearerAuth('JWT')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Confirmer un paiement' })
  @ApiResponse({ status: 200, description: 'Paiement confirmé' })
  confirm(
    @CurrentUser('id') userId: string,
    @Body('orderId') orderId: string,
  ) {
    return this.paymentsService.confirmPayment(userId, orderId);
  }

  @Post('webhook')
  @Public()
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Webhook Stripe' })
  @ApiResponse({ status: 200, description: 'Webhook traité' })
  webhook(
    @Req() req: RawBodyRequest<Request>,
    @Headers('stripe-signature') signature: string,
  ) {
    const rawBody = req.rawBody;
    if (!rawBody) {
      return { error: 'Missing raw body' };
    }
    return this.paymentsService.handleWebhook(rawBody, signature);
  }

  @Post(':orderId/refund')
  @ApiBearerAuth('JWT')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Rembourser un paiement' })
  @ApiParam({ name: 'orderId', description: 'ID de la commande' })
  @ApiResponse({ status: 200, description: 'Paiement remboursé' })
  refund(@Param('orderId') orderId: string) {
    return this.paymentsService.refund(orderId);
  }
}
