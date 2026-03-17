import {
  Controller,
  Post,
  Req,
  Res,
  HttpCode,
  HttpStatus,
  UnauthorizedException,
} from '@nestjs/common';
import { Request, Response } from 'express';
import { RefreshService } from './service';
import { Public } from '../../../../common/decorators/public.decorator';
import type { RefreshResponseDto } from './dto/response.dto';

@Controller('auth')
export class RefreshController {
  constructor(private readonly refreshService: RefreshService) {}

  /**
   * POST /v1/auth/refresh
   * Rotates the refresh token and issues a new access token.
   * See route.md for full specification.
   */
  @Post('refresh')
  @Public()
  @HttpCode(HttpStatus.OK)
  async refresh(
    @Req() req: Request,
    @Res({ passthrough: true }) res: Response,
  ): Promise<RefreshResponseDto> {
    const rawRefreshToken = req.cookies?.['refresh_token'] as string | undefined;
    if (!rawRefreshToken) {
      throw new UnauthorizedException({
        error: {
          code: 'MISSING_REFRESH_TOKEN',
          message: 'No refresh token provided.',
        },
      });
    }

    const schoolId = req.school_id ?? '';
    const ipAddress = req.ip ?? req.socket?.remoteAddress;
    const userAgent = req.headers['user-agent'];

    const { response, newRefreshToken } = await this.refreshService.refresh(
      rawRefreshToken,
      schoolId,
      ipAddress,
      userAgent,
    );

    // Set rotated refresh token — always Secure, always HttpOnly, always SameSite=Strict.
    res.cookie('refresh_token', newRefreshToken, {
      httpOnly: true,
      secure: true,
      sameSite: 'strict',
      path: '/v1/auth',
      maxAge: 7 * 24 * 60 * 60 * 1000,
    });

    return response;
  }
}
