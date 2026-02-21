import { createParamDecorator, ExecutionContext } from '@nestjs/common';
import { JwtPayload } from '../strategies/jwt.strategy';

/**
 * Decorator to extract the current authenticated user from the request.
 *
 * Usage:
 *   @CurrentUser() user: JwtPayload           — Full payload
 *   @CurrentUser('id') userId: string          — Local database user ID (sub)
 *   @CurrentUser('sub') userId: string         — Same as 'id'
 *   @CurrentUser('email') email: string
 *   @CurrentUser('role') role: string
 */
export const CurrentUser = createParamDecorator(
  (data: keyof JwtPayload | 'id' | undefined, ctx: ExecutionContext) => {
    const request = ctx.switchToHttp().getRequest<{ user: JwtPayload }>();
    const user = request.user;

    if (!user) {
      return null;
    }

    // 'id' is an alias for 'sub' (the local database user ID)
    if (data === 'id') {
      return user.sub;
    }

    return data ? user[data] : user;
  },
);
