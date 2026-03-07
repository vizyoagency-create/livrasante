import {
  Injectable,
  Logger,
  HttpException,
  HttpStatus,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { randomInt } from 'crypto';
import { RedisService } from '../redis';
import { SmsService } from '../sms';

const OTP_TTL_SECONDS = 300; // 5 minutes
const OTP_MAX_ATTEMPTS = 5;
const OTP_RATE_LIMIT_MAX = 3;
const OTP_RATE_LIMIT_WINDOW = 900; // 15 minutes

@Injectable()
export class OtpService {
  private readonly logger = new Logger(OtpService.name);
  private readonly isDevMode: boolean;

  constructor(
    private readonly redisService: RedisService,
    private readonly smsService: SmsService,
    private readonly configService: ConfigService,
  ) {
    this.isDevMode =
      this.configService.get<string>('SMS_DEV_MODE', 'true') === 'true';
  }

  /**
   * Generate a 4-digit OTP, store in Redis, and send via SMS.
   * Returns devCode in dev mode for testing.
   */
  async generateAndSend(phone: string): Promise<{ devCode?: string }> {
    // Rate limiting: max 3 sends per phone per 15 min
    await this.checkRateLimit(phone);

    // Generate 4-digit code
    const code = randomInt(1000, 9999).toString();

    // Store in Redis: otp:{phone} → { code, attempts }
    const otpData = JSON.stringify({ code, attempts: 0 });
    await this.redisService.set(`otp:${phone}`, otpData, OTP_TTL_SECONDS);

    // Increment rate limit counter
    const rateLimitKey = `otp-rate:${phone}`;
    const count = await this.redisService.incr(rateLimitKey);
    if (count === 1) {
      await this.redisService.expire(rateLimitKey, OTP_RATE_LIMIT_WINDOW);
    }

    // Send SMS (or log in dev mode)
    await this.smsService.sendOtp(phone, code);

    this.logger.log(`OTP generated for ${phone}`);

    if (this.isDevMode) {
      return { devCode: code };
    }

    return {};
  }

  /**
   * Verify an OTP code for a given phone number.
   * Returns true if valid, throws on error.
   */
  async verify(phone: string, code: string): Promise<boolean> {
    const otpKey = `otp:${phone}`;
    const raw = await this.redisService.get(otpKey);

    if (!raw) {
      throw new HttpException(
        {
          statusCode: HttpStatus.UNAUTHORIZED,
          message: 'Code expiré ou invalide. Demandez un nouveau code.',
          error: 'OtpExpired',
        },
        HttpStatus.UNAUTHORIZED,
      );
    }

    const otpData = JSON.parse(raw) as { code: string; attempts: number };

    // Check max attempts
    if (otpData.attempts >= OTP_MAX_ATTEMPTS) {
      await this.redisService.del(otpKey);
      throw new HttpException(
        {
          statusCode: HttpStatus.TOO_MANY_REQUESTS,
          message: 'Trop de tentatives. Demandez un nouveau code.',
          error: 'OtpMaxAttempts',
        },
        HttpStatus.TOO_MANY_REQUESTS,
      );
    }

    // Increment attempts
    otpData.attempts += 1;
    const remainingTtl = await this.redisService.ttl(otpKey);
    await this.redisService.set(
      otpKey,
      JSON.stringify(otpData),
      remainingTtl > 0 ? remainingTtl : OTP_TTL_SECONDS,
    );

    // Verify code
    if (otpData.code !== code) {
      const remaining = OTP_MAX_ATTEMPTS - otpData.attempts;
      throw new HttpException(
        {
          statusCode: HttpStatus.UNAUTHORIZED,
          message: `Code incorrect. ${remaining} tentative${remaining > 1 ? 's' : ''} restante${remaining > 1 ? 's' : ''}.`,
          error: 'OtpInvalid',
        },
        HttpStatus.UNAUTHORIZED,
      );
    }

    // Code is valid — delete from Redis
    await this.redisService.del(otpKey);
    this.logger.log(`OTP verified for ${phone}`);

    return true;
  }

  /**
   * Check rate limiting for OTP sends
   */
  private async checkRateLimit(phone: string): Promise<void> {
    const rateLimitKey = `otp-rate:${phone}`;
    const countStr = await this.redisService.get(rateLimitKey);
    const count = countStr ? parseInt(countStr, 10) : 0;

    if (count >= OTP_RATE_LIMIT_MAX) {
      const ttl = await this.redisService.ttl(rateLimitKey);
      const minutes = Math.ceil(ttl / 60);
      throw new HttpException(
        {
          statusCode: HttpStatus.TOO_MANY_REQUESTS,
          message: `Trop de tentatives. Réessayez dans ${minutes} minute${minutes > 1 ? 's' : ''}.`,
          error: 'OtpRateLimit',
        },
        HttpStatus.TOO_MANY_REQUESTS,
      );
    }
  }
}
