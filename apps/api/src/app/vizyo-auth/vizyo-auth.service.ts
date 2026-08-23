import {
  ConflictException,
  HttpException,
  HttpStatus,
  Injectable,
  Logger,
} from '@nestjs/common';
import { HttpService } from '@nestjs/axios';
import { ConfigService } from '@nestjs/config';
import { firstValueFrom } from 'rxjs';
import { createHmac } from 'crypto';
import {
  VizgoAuthConfig,
  VizgoAuthUser,
  VizgoAuthTokens,
  VizgoAuthRegisterResponse,
  VizgoAuthRegisterResult,
  VizgoAuthOtpSendResponse,
  VizgoAuthOtpVerifyResponse,
  VizgoAuthUsersResponse,
  VizgoAuthUserDetail,
  VizgoAuthRegisterDto,
  VizgoAuthLoginDto,
} from './vizyo-auth.types';

@Injectable()
export class VizgoAuthService {
  private readonly logger = new Logger(VizgoAuthService.name);
  private readonly config: VizgoAuthConfig;
  private readonly appInternalId: string;

  constructor(
    private readonly httpService: HttpService,
    private readonly configService: ConfigService,
  ) {
    this.config = {
      url: this.configService.getOrThrow<string>('VIZYO_AUTH_URL'),
      appId:
        this.configService.get<string>('VIZYO_AUTH_APP_PUBLIC_ID') ||
        this.configService.getOrThrow<string>('VIZYO_AUTH_APP_ID'),
      appSecret: this.configService.getOrThrow<string>('VIZYO_AUTH_APP_SECRET'),
      hmacEnabled:
        this.configService.get<string>('VIZYO_AUTH_HMAC_ENABLED') === 'true',
    };

    this.appInternalId =
      this.configService.get<string>('VIZYO_AUTH_APP_INTERNAL_ID') || '';

    this.logger.log(
      `VizgoAuthService initialized - URL: ${this.config.url}, HMAC: ${this.config.hmacEnabled}`,
    );
  }

  // ===========================================================================
  // Auth Endpoints
  // ===========================================================================

  /**
   * Register a new user on Vizyo Auth
   */
  async register(dto: VizgoAuthRegisterDto): Promise<VizgoAuthUser> {
    try {
      const body = JSON.stringify(dto);
      const headers = this.buildHeaders(undefined, body);

      const response = await firstValueFrom(
        this.httpService.post<VizgoAuthRegisterResponse | VizgoAuthRegisterResult>(
          `${this.config.url}/v1/auth/register`,
          dto,
          { headers },
        ),
      );

      this.logger.log(`User registered successfully: ${dto.email}`);

      // Response may contain user directly
      if ('user' in response.data && response.data.user?.id) {
        return response.data.user;
      }

      // Vizyo Auth B8 (2026-08-23): the response names its outcome. An address
      // that already had a Vizyo account WITH a password means the submitted
      // password was IGNORED — the legacy flow below would re-login with that
      // password: 401 masked as 500, local user never created, orphan account.
      // Refuse explicitly, before the re-login doomed to fail.
      if ('passwordIgnored' in response.data && response.data.passwordIgnored === true) {
        throw new ConflictException(
          'Un compte Vizyo existe déjà pour cette adresse (utilisé par une autre application Vizyo). Connectez-vous avec le mot de passe de ce compte.',
        );
      }

      // If response is { ok: true }, login to get user ID
      // (pre-B8 directory, or B8 with a valid submitted password: still works)
      if ('ok' in response.data && response.data.ok === true) {
        const tokens = await this.login({
          email: dto.email,
          password: dto.password,
        });
        const user = await this.getMe(tokens.accessToken);
        return user;
      }

      throw new Error(
        `Invalid response from Vizyo Auth: ${JSON.stringify(response.data)}`,
      );
    } catch (error) {
      this.handleError(error, 'register');
    }
  }

  /**
   * Login user via Vizyo Auth
   */
  async login(dto: VizgoAuthLoginDto): Promise<VizgoAuthTokens> {
    try {
      const body = JSON.stringify(dto);
      const headers = this.buildHeaders(undefined, body);

      const response = await firstValueFrom(
        this.httpService.post<VizgoAuthTokens>(
          `${this.config.url}/v1/auth/login`,
          dto,
          { headers },
        ),
      );

      this.logger.log(`User logged in successfully: ${dto.email}`);
      return response.data;
    } catch (error) {
      this.handleError(error, 'login');
    }
  }

  /**
   * Refresh tokens via Vizyo Auth
   */
  async refresh(refreshToken: string): Promise<VizgoAuthTokens> {
    try {
      const body = JSON.stringify({ refreshToken });
      const headers = this.buildHeaders(undefined, body);

      const response = await firstValueFrom(
        this.httpService.post<VizgoAuthTokens>(
          `${this.config.url}/v1/auth/refresh`,
          { refreshToken },
          { headers },
        ),
      );

      this.logger.debug('Tokens refreshed successfully');
      return response.data;
    } catch (error) {
      this.handleError(error, 'refresh');
    }
  }

  /**
   * Logout user (invalidate refresh token)
   */
  async logout(refreshToken: string): Promise<void> {
    try {
      const body = JSON.stringify({ refreshToken });
      const headers = this.buildHeaders(undefined, body);

      await firstValueFrom(
        this.httpService.post(
          `${this.config.url}/v1/auth/logout`,
          { refreshToken },
          { headers },
        ),
      );

      this.logger.debug('User logged out successfully');
    } catch (error) {
      this.handleError(error, 'logout');
    }
  }

  /**
   * Get current user profile from Vizyo Auth
   */
  async getMe(accessToken: string): Promise<VizgoAuthUser> {
    try {
      const headers = this.buildHeaders(accessToken);

      const response = await firstValueFrom(
        this.httpService.get<VizgoAuthUser>(`${this.config.url}/v1/auth/me`, {
          headers,
        }),
      );

      return response.data;
    } catch (error) {
      this.handleError(error, 'getMe');
    }
  }

  /**
   * Delete a user by their Vizyo Auth ID
   */
  async deleteUser(vizgoAuthId: string): Promise<void> {
    try {
      const headers = this.buildHeaders();

      await firstValueFrom(
        this.httpService.delete(`${this.config.url}/v1/users/${vizgoAuthId}`, {
          headers,
        }),
      );

      this.logger.log(`User deleted successfully: ${vizgoAuthId}`);
    } catch (error) {
      this.handleError(error, 'deleteUser');
    }
  }

  // ===========================================================================
  // Phone OTP Auth
  // ===========================================================================

  /**
   * Send OTP code via Vizyo Auth
   */
  async sendOtp(phone: string): Promise<VizgoAuthOtpSendResponse> {
    try {
      const body = JSON.stringify({ phone });
      const headers = this.buildHeaders(undefined, body);

      const response = await firstValueFrom(
        this.httpService.post<VizgoAuthOtpSendResponse>(
          `${this.config.url}/v1/auth/otp/send`,
          { phone },
          { headers },
        ),
      );

      this.logger.log(`OTP sent via Vizyo Auth for: ${phone}`);
      return response.data;
    } catch (error) {
      this.handleError(error, 'sendOtp');
    }
  }

  /**
   * Verify OTP code via Vizyo Auth
   */
  async verifyOtp(
    phone: string,
    code: string,
  ): Promise<VizgoAuthOtpVerifyResponse> {
    try {
      const body = JSON.stringify({ phone, code });
      const headers = this.buildHeaders(undefined, body);

      const response = await firstValueFrom(
        this.httpService.post<VizgoAuthOtpVerifyResponse>(
          `${this.config.url}/v1/auth/otp/verify`,
          { phone, code },
          { headers },
        ),
      );

      this.logger.log(`OTP verified via Vizyo Auth for: ${phone}`);
      return response.data;
    } catch (error) {
      this.handleError(error, 'verifyOtp');
    }
  }

  // ===========================================================================
  // User Management (Admin)
  // ===========================================================================

  isUserManagementAvailable(): boolean {
    return !!this.appInternalId;
  }

  async getAppUsers(
    params: {
      page?: number;
      limit?: number;
      status?: 'active' | 'suspended';
      search?: string;
    } = {},
  ): Promise<VizgoAuthUsersResponse> {
    if (!this.appInternalId) {
      throw new HttpException(
        {
          statusCode: HttpStatus.SERVICE_UNAVAILABLE,
          message: 'User management not configured (missing VIZYO_AUTH_APP_INTERNAL_ID)',
          error: 'VizgoAuthConfigError',
        },
        HttpStatus.SERVICE_UNAVAILABLE,
      );
    }

    try {
      const queryParams = new URLSearchParams();
      if (params.page) queryParams.set('page', params.page.toString());
      if (params.limit) queryParams.set('limit', params.limit.toString());
      if (params.status) queryParams.set('status', params.status);
      if (params.search) queryParams.set('search', params.search);

      const url = `${this.config.url}/v1/apps/${this.appInternalId}/users?${queryParams}`;
      const headers = this.buildHeaders();

      const response = await firstValueFrom(
        this.httpService.get<VizgoAuthUsersResponse>(url, { headers }),
      );

      return response.data;
    } catch (error) {
      this.handleError(error, 'getAppUsers');
    }
  }

  async getAppUser(userId: string): Promise<VizgoAuthUserDetail> {
    if (!this.appInternalId) {
      throw new HttpException(
        {
          statusCode: HttpStatus.SERVICE_UNAVAILABLE,
          message: 'User management not configured (missing VIZYO_AUTH_APP_INTERNAL_ID)',
          error: 'VizgoAuthConfigError',
        },
        HttpStatus.SERVICE_UNAVAILABLE,
      );
    }

    try {
      const url = `${this.config.url}/v1/apps/${this.appInternalId}/users/${userId}`;
      const headers = this.buildHeaders();

      const response = await firstValueFrom(
        this.httpService.get<VizgoAuthUserDetail>(url, { headers }),
      );

      return response.data;
    } catch (error) {
      this.handleError(error, 'getAppUser');
    }
  }

  async updateAppUserStatus(
    userId: string,
    status: 'active' | 'suspended',
  ): Promise<{ ok: boolean; status: string }> {
    if (!this.appInternalId) {
      throw new HttpException(
        {
          statusCode: HttpStatus.SERVICE_UNAVAILABLE,
          message: 'User management not configured (missing VIZYO_AUTH_APP_INTERNAL_ID)',
          error: 'VizgoAuthConfigError',
        },
        HttpStatus.SERVICE_UNAVAILABLE,
      );
    }

    try {
      const body = JSON.stringify({ status });
      const url = `${this.config.url}/v1/apps/${this.appInternalId}/users/${userId}/status`;
      const headers = this.buildHeaders(undefined, body);

      const response = await firstValueFrom(
        this.httpService.patch<{ ok: boolean; status: string }>(
          url,
          { status },
          { headers },
        ),
      );

      this.logger.log(`User ${userId} status updated to ${status}`);
      return response.data;
    } catch (error) {
      this.handleError(error, 'updateAppUserStatus');
    }
  }

  async removeAppUser(userId: string): Promise<{ ok: boolean }> {
    if (!this.appInternalId) {
      throw new HttpException(
        {
          statusCode: HttpStatus.SERVICE_UNAVAILABLE,
          message: 'User management not configured (missing VIZYO_AUTH_APP_INTERNAL_ID)',
          error: 'VizgoAuthConfigError',
        },
        HttpStatus.SERVICE_UNAVAILABLE,
      );
    }

    try {
      const url = `${this.config.url}/v1/apps/${this.appInternalId}/users/${userId}`;
      const headers = this.buildHeaders();

      const response = await firstValueFrom(
        this.httpService.delete<{ ok: boolean }>(url, { headers }),
      );

      this.logger.log(`User ${userId} removed from app`);
      return response.data;
    } catch (error) {
      this.handleError(error, 'removeAppUser');
    }
  }

  // ===========================================================================
  // Private Helpers
  // ===========================================================================

  private buildHeaders(
    accessToken?: string,
    body?: string,
  ): Record<string, string> {
    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
      'X-App-Id': this.config.appId,
    };

    if (accessToken) {
      headers['Authorization'] = `Bearer ${accessToken}`;
    }

    if (this.config.hmacEnabled) {
      const { timestamp, signature } = this.generateHmacSignature(body || '');
      headers['X-App-Timestamp'] = timestamp;
      headers['X-App-Signature'] = signature;
    }

    return headers;
  }

  private generateHmacSignature(body: string): {
    timestamp: string;
    signature: string;
  } {
    const timestamp = Math.floor(Date.now() / 1000).toString();
    const payload = `${timestamp}.${body}`;
    const signature = createHmac('sha256', this.config.appSecret)
      .update(payload)
      .digest('hex');

    return { timestamp, signature };
  }

  private handleError(error: unknown, operation: string): never {
    // An HttpException that is already shaped (explicit business conflict, or
    // the mapped error of a nested call — e.g. login called from register) must
    // pass through untouched: re-wrapping it here masked it as a 500
    // "service unavailable".
    if (error instanceof HttpException) {
      throw error;
    }
    if (this.isAxiosError(error)) {
      const status = error.response?.status || HttpStatus.INTERNAL_SERVER_ERROR;
      const data = error.response?.data as Record<string, unknown> | undefined;

      let message: string;
      if (typeof data?.message === 'string') {
        message = data.message;
      } else if (typeof data?.message === 'object' && data?.message !== null) {
        const msgObj = data.message as Record<string, unknown>;
        message = (msgObj.message as string) || JSON.stringify(data.message);
      } else if (typeof data?.error === 'object' && data?.error !== null) {
        // Vizyo Auth format: { error: { code, message } }
        const errObj = data.error as Record<string, unknown>;
        message = (errObj.message as string) || JSON.stringify(data.error);
      } else if (typeof data?.error === 'string') {
        message = data.error;
      } else {
        message = `Vizyo Auth ${operation} failed`;
      }

      this.logger.error(
        `Vizyo Auth ${operation} error: ${message} (status: ${status})`,
      );

      throw new HttpException(
        {
          statusCode: status,
          message,
          error: `VizgoAuth${this.capitalize(operation)}Error`,
        },
        status,
      );
    }

    this.logger.error(
      `Vizyo Auth ${operation} unexpected error`,
      error instanceof Error ? error.stack : String(error),
    );

    throw new HttpException(
      {
        statusCode: HttpStatus.INTERNAL_SERVER_ERROR,
        message: `Vizyo Auth service unavailable`,
        error: 'VizgoAuthServiceError',
      },
      HttpStatus.INTERNAL_SERVER_ERROR,
    );
  }

  private isAxiosError(
    error: unknown,
  ): error is { response?: { status: number; data: unknown }; stack?: string } {
    return (
      typeof error === 'object' &&
      error !== null &&
      'isAxiosError' in error &&
      (error as { isAxiosError: boolean }).isAxiosError === true
    );
  }

  private capitalize(str: string): string {
    return str.charAt(0).toUpperCase() + str.slice(1);
  }
}
