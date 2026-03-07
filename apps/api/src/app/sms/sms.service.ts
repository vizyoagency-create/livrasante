import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Twilio } from 'twilio';

@Injectable()
export class SmsService {
  private readonly logger = new Logger(SmsService.name);
  private readonly client: Twilio | null;
  private readonly fromNumber: string;
  private readonly isDevMode: boolean;

  constructor(private readonly configService: ConfigService) {
    this.isDevMode =
      this.configService.get<string>('SMS_DEV_MODE', 'true') === 'true';

    const accountSid = this.configService.get<string>('TWILIO_ACCOUNT_SID');
    const authToken = this.configService.get<string>('TWILIO_AUTH_TOKEN');
    this.fromNumber = this.configService.get<string>(
      'TWILIO_PHONE_NUMBER',
      '',
    );

    if (!this.isDevMode && accountSid && authToken) {
      this.client = new Twilio(accountSid, authToken);
      this.logger.log('SmsService initialized with Twilio');
    } else {
      this.client = null;
      this.logger.log('SmsService initialized in DEV MODE (no real SMS)');
    }
  }

  /**
   * Send an OTP code via SMS.
   * In dev mode, logs the code instead of sending a real SMS.
   */
  async sendOtp(phone: string, code: string): Promise<void> {
    const message = `Votre code de vérification LivraSanté : ${code}. Valable 5 minutes.`;

    if (this.isDevMode || !this.client) {
      this.logger.log(`[DEV MODE] OTP for ${phone}: ${code}`);
      return;
    }

    try {
      await this.client.messages.create({
        body: message,
        from: this.fromNumber,
        to: phone,
      });
      this.logger.log(`SMS sent to ${phone}`);
    } catch (error) {
      this.logger.error(
        `Failed to send SMS to ${phone}: ${error instanceof Error ? error.message : String(error)}`,
      );
      throw error;
    }
  }
}
