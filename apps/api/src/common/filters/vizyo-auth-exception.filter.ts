import {
  ExceptionFilter,
  Catch,
  ArgumentsHost,
  HttpException,
  HttpStatus,
  Logger,
} from '@nestjs/common';
import { Response } from 'express';

/**
 * Vizyo Auth Error Codes
 */
export enum VizgoAuthErrorCode {
  TOKEN_EXPIRED = 'TOKEN_EXPIRED',
  TOKEN_INVALID = 'TOKEN_INVALID',
  HMAC_ERROR = 'HMAC_ERROR',
  VIZYO_AUTH_UNAVAILABLE = 'VIZYO_AUTH_UNAVAILABLE',
  INVALID_CREDENTIALS = 'INVALID_CREDENTIALS',
  USER_NOT_FOUND = 'USER_NOT_FOUND',
  EMAIL_ALREADY_EXISTS = 'EMAIL_ALREADY_EXISTS',
  UNKNOWN_ERROR = 'UNKNOWN_ERROR',
}

export interface VizgoAuthErrorResponse {
  statusCode: number;
  error: string;
  code: VizgoAuthErrorCode;
  message: string;
  timestamp: string;
}

@Catch(HttpException)
export class VizgoAuthExceptionFilter implements ExceptionFilter {
  private readonly logger = new Logger(VizgoAuthExceptionFilter.name);

  catch(exception: HttpException, host: ArgumentsHost) {
    const ctx = host.switchToHttp();
    const response = ctx.getResponse<Response>();
    const status = exception.getStatus();
    const exceptionResponse = exception.getResponse() as
      | string
      | { message?: string; error?: string };

    const errorMessage =
      typeof exceptionResponse === 'string'
        ? exceptionResponse
        : exceptionResponse.message || 'Unknown error';

    const errorType =
      typeof exceptionResponse === 'string'
        ? 'Error'
        : exceptionResponse.error || 'Error';

    // Only process Vizyo Auth errors
    if (!this.isVizgoAuthError(errorType)) {
      // Let default exception handler deal with non-Vizyo errors
      response.status(status).json(
        typeof exceptionResponse === 'string'
          ? { statusCode: status, message: exceptionResponse }
          : { statusCode: status, ...exceptionResponse },
      );
      return;
    }

    const code = this.determineErrorCode(status, errorMessage, errorType);

    const errorResponse: VizgoAuthErrorResponse = {
      statusCode: status,
      error: this.getErrorLabel(code),
      code,
      message: this.getUserFriendlyMessage(code, errorMessage),
      timestamp: new Date().toISOString(),
    };

    this.logger.warn(
      `Vizyo Auth Error [${code}]: ${errorMessage} (status: ${status})`,
    );

    response.status(status).json(errorResponse);
  }

  private isVizgoAuthError(errorType: string): boolean {
    return errorType.toLowerCase().includes('vizgoauth') ||
           errorType.toLowerCase().includes('vizyo');
  }

  private determineErrorCode(
    status: number,
    message: string,
    errorType: string,
  ): VizgoAuthErrorCode {
    const lowerMessage = message.toLowerCase();

    if (status === HttpStatus.SERVICE_UNAVAILABLE) {
      return VizgoAuthErrorCode.VIZYO_AUTH_UNAVAILABLE;
    }

    if (status === HttpStatus.UNAUTHORIZED) {
      // HMAC errors (timestamp drift, bad signature) — server clock issue
      if (lowerMessage.includes('hmac') || lowerMessage.includes('timestamp')) {
        return VizgoAuthErrorCode.HMAC_ERROR;
      }
      if (lowerMessage.includes('expired') || lowerMessage.includes('expir')) {
        return VizgoAuthErrorCode.TOKEN_EXPIRED;
      }
      // "credentials" must be checked BEFORE "invalid" because
      // "Invalid credentials" contains both substrings
      if (lowerMessage.includes('credentials')) {
        return VizgoAuthErrorCode.INVALID_CREDENTIALS;
      }
      if (lowerMessage.includes('invalid') || lowerMessage.includes('malformed')) {
        return VizgoAuthErrorCode.TOKEN_INVALID;
      }
      return VizgoAuthErrorCode.TOKEN_INVALID;
    }

    if (status === HttpStatus.NOT_FOUND && lowerMessage.includes('user')) {
      return VizgoAuthErrorCode.USER_NOT_FOUND;
    }

    if (status === HttpStatus.CONFLICT && lowerMessage.includes('email')) {
      return VizgoAuthErrorCode.EMAIL_ALREADY_EXISTS;
    }

    if (
      lowerMessage.includes('unavailable') ||
      lowerMessage.includes('timeout')
    ) {
      return VizgoAuthErrorCode.VIZYO_AUTH_UNAVAILABLE;
    }

    return VizgoAuthErrorCode.UNKNOWN_ERROR;
  }

  private getErrorLabel(code: VizgoAuthErrorCode): string {
    const labels: Record<VizgoAuthErrorCode, string> = {
      [VizgoAuthErrorCode.TOKEN_EXPIRED]: 'Token Expired',
      [VizgoAuthErrorCode.TOKEN_INVALID]: 'Invalid Token',
      [VizgoAuthErrorCode.HMAC_ERROR]: 'HMAC Validation Error',
      [VizgoAuthErrorCode.VIZYO_AUTH_UNAVAILABLE]: 'Authentication Service Unavailable',
      [VizgoAuthErrorCode.INVALID_CREDENTIALS]: 'Invalid Credentials',
      [VizgoAuthErrorCode.USER_NOT_FOUND]: 'User Not Found',
      [VizgoAuthErrorCode.EMAIL_ALREADY_EXISTS]: 'Email Already Exists',
      [VizgoAuthErrorCode.UNKNOWN_ERROR]: 'Authentication Error',
    };

    return labels[code];
  }

  private getUserFriendlyMessage(
    code: VizgoAuthErrorCode,
    originalMessage: string,
  ): string {
    const messages: Record<VizgoAuthErrorCode, string> = {
      [VizgoAuthErrorCode.TOKEN_EXPIRED]:
        'Votre session a expiré. Veuillez vous reconnecter.',
      [VizgoAuthErrorCode.TOKEN_INVALID]:
        'Session invalide. Veuillez vous reconnecter.',
      [VizgoAuthErrorCode.HMAC_ERROR]:
        "Erreur de synchronisation horloge serveur. Vérifiez que l'heure système est correcte.",
      [VizgoAuthErrorCode.VIZYO_AUTH_UNAVAILABLE]:
        "Le service d'authentification est temporairement indisponible. Réessayez dans quelques instants.",
      [VizgoAuthErrorCode.INVALID_CREDENTIALS]:
        'Email ou mot de passe incorrect.',
      [VizgoAuthErrorCode.USER_NOT_FOUND]: 'Utilisateur non trouvé.',
      [VizgoAuthErrorCode.EMAIL_ALREADY_EXISTS]:
        'Cet email est déjà utilisé. Veuillez en choisir un autre.',
      [VizgoAuthErrorCode.UNKNOWN_ERROR]: originalMessage,
    };

    return messages[code];
  }
}
