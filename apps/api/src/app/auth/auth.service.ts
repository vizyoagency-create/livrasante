import { Injectable, Logger, BadRequestException } from '@nestjs/common';
import { LoginDto, RegisterDto, CompleteProfileDto } from './dto';
import {
  VizgoAuthService,
  VizgoAuthTokens,
  VizgoAuthUser,
} from '../vizyo-auth';
import { UsersService } from '../users/users.service';
import { ClientsService } from '../clients/clients.service';
import { PharmaciesService } from '../pharmacies/pharmacies.service';
import { DriversService } from '../drivers/drivers.service';
import { UserRole } from '@prisma/client';

/**
 * Type de retour étendu pour getMe avec les données locales
 */
export interface MeResponse extends Omit<VizgoAuthUser, 'phone'> {
  role: string;
  status: string;
  firstName?: string | null;
  lastName?: string | null;
  phone?: string | null;
  localId: string;
  pharmacyId?: string | null;
  isValidated?: boolean;
  isDriverValidated?: boolean;
  hasSubmittedKyc?: boolean;
  driverId?: string | null;
}

@Injectable()
export class AuthService {
  private readonly logger = new Logger(AuthService.name);

  constructor(
    private readonly vizgoAuthService: VizgoAuthService,
    private readonly usersService: UsersService,
    private readonly clientsService: ClientsService,
    private readonly pharmaciesService: PharmaciesService,
    private readonly driversService: DriversService,
  ) {}

  /**
   * Register new user via Vizyo Auth and create local user with role
   */
  async register(registerDto: RegisterDto): Promise<VizgoAuthUser> {
    this.logger.log(
      `Registration attempt for ${registerDto.role}: ${registerDto.email}`,
    );

    // Validate pharmacy-specific fields
    if (registerDto.role === UserRole.PHARMACY) {
      if (
        !registerDto.pharmacyName ||
        !registerDto.siret ||
        !registerDto.pharmacyAddress ||
        !registerDto.pharmacyCity ||
        !registerDto.pharmacyPostalCode
      ) {
        throw new BadRequestException(
          'Les champs pharmacyName, siret, pharmacyAddress, pharmacyCity et pharmacyPostalCode sont requis pour le rôle PHARMACY',
        );
      }
    }

    // 1. Register on Vizyo Auth
    const vizgoUser = await this.vizgoAuthService.register({
      email: registerDto.email,
      password: registerDto.password,
      displayName: registerDto.displayName,
    });

    // 2. Create local user with the specified role
    const localUser = await this.usersService.createWithRole({
      vizgoAuthId: vizgoUser.id,
      email: vizgoUser.email,
      displayName: vizgoUser.displayName,
      firstName: registerDto.firstName,
      lastName: registerDto.lastName,
      phone: registerDto.phone,
      role: registerDto.role as UserRole,
    });

    // 3. Create role-specific record (skip if already exists, e.g. seed accounts)
    if (registerDto.role === UserRole.CLIENT) {
      try {
        await this.clientsService.getProfile(localUser.id);
      } catch {
        await this.clientsService.createClientRecord(
          localUser.id,
          registerDto.firstName || vizgoUser.displayName.split(' ')[0] || '',
          registerDto.lastName || vizgoUser.displayName.split(' ').slice(1).join(' ') || '',
        );
      }
    } else if (registerDto.role === UserRole.PHARMACY) {
      try {
        await this.pharmaciesService.getProfile(localUser.id);
      } catch {
        await this.pharmaciesService.createPharmacyRecord(localUser.id, {
          name: registerDto.pharmacyName as string,
          siret: registerDto.siret as string,
          address: registerDto.pharmacyAddress as string,
          city: registerDto.pharmacyCity as string,
          postalCode: registerDto.pharmacyPostalCode as string,
          lat: registerDto.lat ?? 0,
          lng: registerDto.lng ?? 0,
          phone: registerDto.phone,
          licenceUrl: registerDto.licenceUrl,
          openingHours: registerDto.openingHours,
        });
      }
    } else if (registerDto.role === UserRole.DRIVER) {
      try {
        await this.driversService.getProfile(localUser.id);
      } catch {
        await this.driversService.createDriverRecord(
          localUser.id,
          registerDto.firstName || vizgoUser.displayName.split(' ')[0] || '',
          registerDto.lastName || vizgoUser.displayName.split(' ').slice(1).join(' ') || '',
        );
      }
    }

    this.logger.log(
      `User registered: ${vizgoUser.email} (role: ${registerDto.role})`,
    );
    return vizgoUser;
  }

  /**
   * Login user via Vizyo Auth and sync local database
   */
  async login(loginDto: LoginDto): Promise<VizgoAuthTokens> {
    this.logger.log(`Login attempt for: ${loginDto.email}`);
    const tokens = await this.vizgoAuthService.login(loginDto);

    // Sync user to local DB (creates if missing, e.g. after seed reset)
    try {
      const vizgoUser = await this.vizgoAuthService.getMe(tokens.accessToken);
      const localUser = await this.usersService.syncFromVizgoAuth(vizgoUser);

      // Ensure role-specific record exists (handles seed accounts)
      if (localUser.role === UserRole.CLIENT) {
        try {
          await this.clientsService.getProfile(localUser.id);
        } catch {
          const nameParts = vizgoUser.displayName.split(' ');
          await this.clientsService.createClientRecord(
            localUser.id,
            nameParts[0] || '',
            nameParts.slice(1).join(' ') || '',
          );
        }
      } else if (localUser.role === UserRole.DRIVER) {
        try {
          await this.driversService.getProfile(localUser.id);
        } catch {
          const nameParts = vizgoUser.displayName.split(' ');
          await this.driversService.createDriverRecord(
            localUser.id,
            nameParts[0] || '',
            nameParts.slice(1).join(' ') || '',
          );
        }
      }
    } catch (syncError) {
      // Non-blocking — login still succeeds, sync will happen on next /auth/me
      this.logger.warn(
        `User sync during login failed: ${syncError instanceof Error ? syncError.message : String(syncError)}`,
      );
    }

    return tokens;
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

  // ===========================================================================
  // Phone OTP Auth
  // ===========================================================================

  /**
   * Send OTP code to phone number via Vizyo Auth
   */
  async sendOtp(
    phone: string,
  ): Promise<{ message: string; devCode?: string }> {
    this.logger.log(`OTP send request for: ${phone}`);
    const result = await this.vizgoAuthService.sendOtp(phone);
    return {
      message: result.message,
      devCode: result.devCode,
    };
  }

  /**
   * Verify OTP code via Vizyo Auth and sync user to local DB
   */
  async verifyOtp(
    phone: string,
    code: string,
  ): Promise<{
    accessToken: string;
    refreshToken: string;
    expiresIn: number;
    isNewUser: boolean;
  }> {
    this.logger.log(`OTP verify request for: ${phone}`);

    // 1. Verify OTP via Vizyo Auth — returns Vizyo Auth tokens
    const otpResult = await this.vizgoAuthService.verifyOtp(phone, code);

    // 2. Get user profile from Vizyo Auth
    const vizgoUser = await this.vizgoAuthService.getMe(
      otpResult.accessToken,
    );

    // 3. Sync to local DB (creates user if needed, handles phone placeholder migration)
    const localUser = await this.usersService.syncFromVizgoAuth(
      vizgoUser,
      phone,
    );

    // 4. If new user, ensure Client record exists
    if (otpResult.isNewUser) {
      try {
        await this.clientsService.getProfile(localUser.id);
      } catch {
        await this.clientsService.createClientRecord(localUser.id, '', '');
      }
      this.logger.log(`New user auto-registered via phone OTP: ${phone}`);
    }

    this.logger.log(
      `OTP login successful for: ${phone} (isNewUser: ${otpResult.isNewUser})`,
    );

    return {
      accessToken: otpResult.accessToken,
      refreshToken: otpResult.refreshToken,
      expiresIn: otpResult.expiresIn,
      isNewUser: otpResult.isNewUser,
    };
  }

  /**
   * Complete user profile after phone OTP registration (onboarding)
   */
  async completeProfile(
    userId: string,
    data: CompleteProfileDto,
  ): Promise<void> {
    this.logger.log(`Profile completion for user: ${userId}`);

    const displayName = `${data.firstName} ${data.lastName}`;

    // Update user record
    await this.usersService.updateProfile(userId, {
      displayName,
      email: data.email,
    });

    // Update client record
    try {
      await this.clientsService.updateProfile(userId, {
        firstName: data.firstName,
        lastName: data.lastName,
      });
    } catch {
      // Client record may not exist — create it
      await this.clientsService.createClientRecord(
        userId,
        data.firstName,
        data.lastName,
      );
    }

    this.logger.log(`Profile completed for user: ${userId}`);
  }

  /**
   * Get current user profile — merges Vizyo Auth data with local DB data
   */
  async getMe(accessToken: string): Promise<MeResponse> {
    // 1. Get profile from Vizyo Auth
    const vizgoUser = await this.vizgoAuthService.getMe(accessToken);

    // 2. Sync with local database (creates user if not exists)
    const localUser = await this.usersService.syncFromVizgoAuth(vizgoUser);

    // 3. Enrich with role-specific data
    let firstName: string | null = null;
    let lastName: string | null = null;
    let pharmacyId: string | null = null;
    let isValidated: boolean | undefined = undefined;
    let isDriverValidated: boolean | undefined = undefined;
    let hasSubmittedKyc: boolean | undefined = undefined;
    let driverId: string | null = null;

    if (localUser.role === UserRole.CLIENT) {
      try {
        const client = await this.clientsService.getProfile(localUser.id);
        firstName = client.firstName;
        lastName = client.lastName;
      } catch {
        // Client record may not exist yet for legacy users
      }
    } else if (localUser.role === UserRole.PHARMACY) {
      try {
        const pharmacy = await this.pharmaciesService.getProfile(localUser.id);
        pharmacyId = pharmacy.id;
        isValidated = pharmacy.isValidated;
      } catch {
        // Pharmacy record may not exist yet
      }
    } else if (localUser.role === UserRole.DRIVER) {
      try {
        const driver = await this.driversService.getProfile(localUser.id);
        firstName = driver.firstName;
        lastName = driver.lastName;
        isDriverValidated = driver.isValidated;
        driverId = driver.id;
        hasSubmittedKyc = !!(driver.idDocUrl && driver.kbisUrl);
      } catch {
        // Driver record may not exist yet
      }
    }

    return {
      ...vizgoUser,
      localId: localUser.id,
      role: localUser.role,
      status: localUser.isActive ? 'ACTIVE' : 'SUSPENDED',
      firstName,
      lastName,
      phone: localUser.phone,
      pharmacyId,
      isValidated,
      isDriverValidated,
      hasSubmittedKyc,
      driverId,
    };
  }
}
