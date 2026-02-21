import { Injectable, UnauthorizedException } from '@nestjs/common';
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
  email: string;
  role: string;
}

/**
 * Custom JWT Strategy that validates tokens via Vizyo Auth API.
 *
 * We use passport-custom instead of passport-jwt because:
 * - Vizyo Auth signs JWT tokens with their own secret key
 * - We don't have access to that secret
 * - Instead, we validate tokens by calling Vizyo Auth's /me endpoint
 */
@Injectable()
export class JwtStrategy extends PassportStrategy(Strategy, 'jwt') {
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
      // Validate token with Vizyo Auth
      const vizgoUser = await this.vizgoAuthService.getMe(token);

      // Look up the local user by Vizyo Auth ID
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
