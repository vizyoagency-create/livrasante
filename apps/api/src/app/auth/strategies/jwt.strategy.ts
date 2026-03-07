import { Injectable, Logger, UnauthorizedException } from '@nestjs/common';
import { PassportStrategy } from '@nestjs/passport';
import { Strategy } from 'passport-custom';
import { Request } from 'express';
import { VizgoAuthService } from '../../vizyo-auth';
import { UsersService } from '../../users/users.service';

/**
 * JWT payload attached to req.user after authentication
 */
export interface JwtPayload {
  sub: string; // Local database user ID
  vizgoAuthId: string;
  email: string | null;
  role: string;
}

/**
 * JWT Strategy that validates all tokens via Vizyo Auth API.
 *
 * Both email/password and phone/OTP tokens are now Vizyo Auth tokens,
 * validated by calling the Vizyo Auth `/v1/auth/me` endpoint.
 *
 * We use passport-custom because Vizyo Auth signs JWT tokens with their
 * own secret key — we don't have access to that secret for local verification.
 */
@Injectable()
export class JwtStrategy extends PassportStrategy(Strategy, 'jwt') {
  private readonly logger = new Logger(JwtStrategy.name);

  constructor(
    private readonly vizgoAuthService: VizgoAuthService,
    private readonly usersService: UsersService,
  ) {
    super();
  }

  async validate(req: Request): Promise<JwtPayload> {
    const authHeader = req.headers.authorization;

    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      throw new UnauthorizedException(
        'Missing or invalid authorization header',
      );
    }

    const token = authHeader.replace('Bearer ', '');

    try {
      const vizgoUser = await this.vizgoAuthService.getMe(token);
      const localUser = await this.usersService.findByVizgoAuthId(
        vizgoUser.id,
      );

      if (!localUser) {
        throw new UnauthorizedException('User not found in local database');
      }

      return {
        sub: localUser.id,
        vizgoAuthId: vizgoUser.id,
        email: localUser.email,
        role: localUser.role,
      };
    } catch (error) {
      if (error instanceof UnauthorizedException) {
        throw error;
      }
      throw new UnauthorizedException('Invalid or expired token');
    }
  }
}
