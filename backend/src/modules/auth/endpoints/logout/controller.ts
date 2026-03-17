import {
  Controller,
  Post,
  Req,
  Res,
  HttpCode,
  HttpStatus,
  UseGuards,
} from '@nestjs/common';
import { Request, Response } from 'express';
import { LogoutService } from './service';
import { JwtAuthGuard } from '../../../../common/guards/jwt-auth.guard';
import { CurrentUser } from '../../../../common/decorators/current-user.decorator';
import type { AuthUser } from '@schoolos/types';
import type { LogoutResponseDto } from './dto/response.dto';

@Controller('auth')
export class LogoutController {
  constructor(private readonly logoutService: LogoutService) {}

  /**
   * POST /v1/auth/logout
   * Revokes the current session and clears the refresh token cookie.
   * See route.md for full specification.
   */
  @Post('logout')
  @UseGuards(JwtAuthGuard)
  @HttpCode(HttpStatus.OK)
  async logout(
    @CurrentUser() user: AuthUser,
    @Req() req: Request,
    @Res({ passthrough: true }) res: Response,
  ): Promise<LogoutResponseDto> {
    const rawRefreshToken = req.cookies?.['refresh_token'] as string | undefined;
    const ipAddress = req.ip ?? req.socket?.remoteAddress;

    const result = await this.logoutService.logout(
      user.id,
      user.school_id,
      rawRefreshToken,
      ipAddress,
    );

    // Clear the refresh token cookie — same flags as when it was set
    res.clearCookie('refresh_token', {
      httpOnly: true,
      secure: true,
      sameSite: 'strict',
      path: '/v1/auth',
    });

    return result;
  }
}
