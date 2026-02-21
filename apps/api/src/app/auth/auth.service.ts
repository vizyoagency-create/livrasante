import { Injectable, Logger } from '@nestjs/common';
import { LoginDto, RegisterDto } from './dto';
import {
  VizgoAuthService,
  VizgoAuthTokens,
  VizgoAuthUser,
} from '../vizyo-auth';
import { UsersService } from '../users/users.service';
import { UserRole } from '@prisma/client';

/**
 * Type de retour étendu pour getMe avec les données locales
 */
export interface MeResponse extends VizgoAuthUser {
  role: string;
  status: string;
  firstName?: string | null;
  lastName?: string | null;
  phone?: string | null;
  localId: string;
}

@Injectable()
export class AuthService {
  private readonly logger = new Logger(AuthService.name);

  constructor(
    private readonly vizgoAuthService: VizgoAuthService,
    private readonly usersService: UsersService,
  ) {}

  /**
   * Register new user via Vizyo Auth and create local user with role
   */
  async register(registerDto: RegisterDto): Promise<VizgoAuthUser> {
    this.logger.log(
      `Registration attempt for ${registerDto.role}: ${registerDto.email}`,
    );

    // 1. Register on Vizyo Auth
    const vizgoUser = await this.vizgoAuthService.register({
      email: registerDto.email,
      password: registerDto.password,
      displayName: registerDto.displayName,
    });

    // 2. Create local user with the specified role
    await this.usersService.createWithRole({
      vizgoAuthId: vizgoUser.id,
      email: vizgoUser.email,
      displayName: vizgoUser.displayName,
      firstName: registerDto.firstName,
      lastName: registerDto.lastName,
      phone: registerDto.phone,
      role: registerDto.role as UserRole,
    });

    this.logger.log(
      `User registered: ${vizgoUser.email} (role: ${registerDto.role})`,
    );
    return vizgoUser;
  }

  /**
   * Login user via Vizyo Auth
   */
  async login(loginDto: LoginDto): Promise<VizgoAuthTokens> {
    this.logger.log(`Login attempt for: ${loginDto.email}`);
    return this.vizgoAuthService.login(loginDto);
  }

  /**
   * Logout user via Vizyo Auth
   */
  async logout(refreshToken: string): Promise<void> {
    this.logger.log('Logout request');
    return this.vizgoAuthService.logout(refreshToken);
  }

  /**
   * Refresh tokens via Vizyo Auth
   */
  async refresh(refreshToken: string): Promise<VizgoAuthTokens> {
    this.logger.debug('Token refresh request');
    return this.vizgoAuthService.refresh(refreshToken);
  }

  /**
   * Get current user profile — merges Vizyo Auth data with local DB data
   */
  async getMe(accessToken: string): Promise<MeResponse> {
    // 1. Get profile from Vizyo Auth
    const vizgoUser = await this.vizgoAuthService.getMe(accessToken);

    // 2. Sync with local database (creates user if not exists)
    const localUser = await this.usersService.syncFromVizgoAuth(vizgoUser);

    // 3. Return merged data
    // Note: firstName/lastName will be enriched in Phase 2-4 when Client/Driver modules are expanded
    return {
      ...vizgoUser,
      localId: localUser.id,
      role: localUser.role,
      status: localUser.isActive ? 'ACTIVE' : 'SUSPENDED',
      firstName: null,
      lastName: null,
      phone: localUser.phone,
    };
  }
}
