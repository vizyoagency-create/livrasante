import {
  Controller,
  Post,
  Body,
  Get,
  HttpCode,
  HttpStatus,
  Headers,
} from '@nestjs/common';
import {
  ApiTags,
  ApiOperation,
  ApiResponse,
  ApiBearerAuth,
  ApiBody,
  ApiHeader,
} from '@nestjs/swagger';
import { AuthService } from './auth.service';
import {
  LoginDto,
  LogoutDto,
  RefreshDto,
  RegisterDto,
  SendOtpDto,
  VerifyOtpDto,
  CompleteProfileDto,
} from './dto';
import { Public, CurrentUser } from './decorators';
import { JwtPayload } from './strategies';

@ApiTags('Auth')
@Controller('auth')
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  @Public()
  @Post('register')
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({
    summary: 'Inscription utilisateur',
    description:
      'Crée un nouveau compte utilisateur via Vizyo Auth + utilisateur local',
  })
  @ApiBody({ type: RegisterDto })
  @ApiResponse({ status: 201, description: 'Inscription réussie' })
  @ApiResponse({ status: 400, description: 'Données invalides' })
  @ApiResponse({ status: 409, description: 'Email déjà utilisé' })
  async register(@Body() registerDto: RegisterDto) {
    const user = await this.authService.register(registerDto);
    return {
      success: true,
      message: 'Inscription réussie',
      user,
    };
  }

  @Public()
  @Post('login')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Connexion utilisateur',
    description:
      'Authentifie un utilisateur via Vizyo Auth et retourne les tokens',
  })
  @ApiBody({ type: LoginDto })
  @ApiResponse({
    status: 200,
    description: 'Connexion réussie, tokens retournés',
    schema: {
      type: 'object',
      properties: {
        accessToken: { type: 'string' },
        refreshToken: { type: 'string' },
        expiresIn: { type: 'number' },
      },
    },
  })
  @ApiResponse({ status: 401, description: 'Identifiants invalides' })
  login(@Body() loginDto: LoginDto) {
    return this.authService.login(loginDto);
  }

  @Public()
  @Post('logout')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({
    summary: 'Déconnexion utilisateur',
    description: 'Invalide le refresh token via Vizyo Auth',
  })
  @ApiBody({ type: LogoutDto })
  @ApiResponse({ status: 204, description: 'Déconnexion réussie' })
  logout(@Body() logoutDto: LogoutDto) {
    return this.authService.logout(logoutDto.refreshToken);
  }

  @Public()
  @Post('refresh')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Renouveler les tokens',
    description: 'Utilise le refresh token pour obtenir de nouveaux tokens via Vizyo Auth',
  })
  @ApiBody({ type: RefreshDto })
  @ApiResponse({
    status: 200,
    description: 'Tokens renouvelés',
    schema: {
      type: 'object',
      properties: {
        accessToken: { type: 'string' },
        refreshToken: { type: 'string' },
        expiresIn: { type: 'number' },
      },
    },
  })
  @ApiResponse({ status: 401, description: 'Refresh token invalide ou expiré' })
  refresh(@Body() refreshDto: RefreshDto) {
    return this.authService.refresh(refreshDto.refreshToken);
  }

  // ─── Phone OTP Auth ──────────────────────────────────────────

  @Public()
  @Post('phone/send-otp')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Envoyer un code OTP par SMS',
    description:
      'Envoie un code de vérification à 4 chiffres au numéro de téléphone fourni',
  })
  @ApiBody({ type: SendOtpDto })
  @ApiResponse({
    status: 200,
    description: 'Code envoyé',
    schema: {
      type: 'object',
      properties: {
        message: { type: 'string' },
        devCode: { type: 'string', description: 'Mode dev uniquement' },
      },
    },
  })
  @ApiResponse({ status: 400, description: 'Numéro invalide' })
  @ApiResponse({ status: 429, description: 'Trop de tentatives' })
  sendOtp(@Body() dto: SendOtpDto) {
    return this.authService.sendOtp(dto.phone);
  }

  @Public()
  @Post('phone/verify-otp')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Vérifier le code OTP',
    description:
      "Vérifie le code OTP et retourne les tokens d'authentification. Crée le compte si nouveau numéro.",
  })
  @ApiBody({ type: VerifyOtpDto })
  @ApiResponse({
    status: 200,
    description: 'Vérification réussie, tokens retournés',
    schema: {
      type: 'object',
      properties: {
        accessToken: { type: 'string' },
        refreshToken: { type: 'string' },
        expiresIn: { type: 'number' },
        isNewUser: { type: 'boolean' },
      },
    },
  })
  @ApiResponse({ status: 401, description: 'Code incorrect ou expiré' })
  @ApiResponse({ status: 429, description: 'Trop de tentatives' })
  verifyOtp(@Body() dto: VerifyOtpDto) {
    return this.authService.verifyOtp(dto.phone, dto.code);
  }

  @Post('complete-profile')
  @HttpCode(HttpStatus.OK)
  @ApiBearerAuth('JWT')
  @ApiOperation({
    summary: "Compléter le profil après inscription par téléphone",
    description:
      "Permet de renseigner prénom, nom et email après l'inscription par OTP",
  })
  @ApiBody({ type: CompleteProfileDto })
  @ApiResponse({ status: 200, description: 'Profil complété' })
  @ApiResponse({ status: 401, description: 'Non authentifié' })
  async completeProfile(
    @CurrentUser('id') userId: string,
    @Body() dto: CompleteProfileDto,
  ) {
    await this.authService.completeProfile(userId, dto);
    return { success: true, message: 'Profil complété' };
  }

  // ─── Profile ──────────────────────────────────────────────

  @Get('me')
  @ApiBearerAuth('JWT')
  @ApiOperation({
    summary: 'Profil utilisateur',
    description:
      "Retourne les informations de l'utilisateur connecté (Vizyo Auth + données locales)",
  })
  @ApiHeader({
    name: 'Authorization',
    description: 'Bearer access token',
    required: true,
  })
  @ApiResponse({ status: 200, description: 'Profil utilisateur' })
  @ApiResponse({ status: 401, description: 'Non authentifié' })
  getMe(@Headers('authorization') authHeader: string) {
    const accessToken = authHeader?.replace('Bearer ', '') || '';
    return this.authService.getMe(accessToken);
  }
}
