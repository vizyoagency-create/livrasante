import { Injectable, Logger, UnauthorizedException } from '@nestjs/common';
import { PassportStrategy } from '@nestjs/passport';
import { Strategy } from 'passport-custom';
import { Request } from 'express';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import { VizgoAuthService } from '../../vizyo-auth';
import { UsersService } from '../../users/users.service';

/**
 * JWT payload attached to req.user after authentication
 */
export interface JwtPayload {
  sub: string; // Local database user ID
  vizgoAuthId: string;
  email: string;
  role: string;
}

/**
 * Local JWT token payload (phone OTP auth)
 */
interface LocalJwtPayload {
  sub: string;
  phone: string;
  role: string;
  type: 'local';
}

/**
 * Hybrid JWT Strategy that validates tokens via:
 * 1. Local JWT verification (phone OTP tokens signed by us)
 * 2. Vizyo Auth API (email/password tokens signed by Vizyo Auth)
 *
 * We use passport-custom instead of passport-jwt because:
 * - Vizyo Auth signs JWT tokens with their own secret key
 * - We don't have access to that secret
 * - We also sign local tokens for phone OTP auth
 * - We try local verification first (faster), then fallback to Vizyo Auth
 */
@Injectable()
export class JwtStrategy extends PassportStrategy(Strategy, 'jwt') {
  private readonly logger = new Logger(JwtStrategy.name);

  constructor(
    private readonly vizgoAuthService: VizgoAuthService,
    private readonly usersService: UsersService,
    private readonly jwtService: JwtService,
    private readonly configService: ConfigService,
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

    // 1. Try local JWT verification first (phone OTP tokens)
    try {
      const payload = this.jwtService.verify<LocalJwtPayload>(token, {
        secret: this.configService.getOrThrow<string>('JWT_SECRET'),
      });

      if (payload.type === 'local' && payload.sub) {
        const localUser = await this.usersService.findById(payload.sub);
        if (!localUser) {
          throw new UnauthorizedException('User not found');
        }

        return {
          sub: localUser.id,
          vizgoAuthId: localUser.vizgoAuthId,
          email: localUser.email,
          role: localUser.role,
        };
      }
    } catch {
      // Not a local token — try Vizyo Auth
    }

    // 2. Fallback to Vizyo Auth validation
    try {
      const vizgoUser = await this.vizgoAuthService.getMe(token);
      const localUser = await this.usersService.findByVizgoAuthId(vizgoUser.id);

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
