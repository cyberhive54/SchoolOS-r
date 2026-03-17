import {
  Controller,
  Post,
  Body,
  Req,
  Res,
  HttpCode,
  HttpStatus,
} from '@nestjs/common';
import { Request, Response } from 'express';
import { VerifyOtpService } from './service';
import { VerifyOtpRequestDto } from './dto/request.dto';
import { Public } from '../../../../common/decorators/public.decorator';
import type { VerifyOtpResponseDto } from './dto/response.dto';

const REFRESH_TOKEN_COOKIE = 'refresh_token';
const REFRESH_TOKEN_PATH = '/v1/auth';

@Controller('auth')
export class VerifyOtpController {
  constructor(private readonly verifyOtpService: VerifyOtpService) {}

  /**
   * POST /v1/auth/verify-otp
   * Step 2 of 2FA login — verifies OTP and issues tokens.
   * See route.md for full specification.
   */
  @Post('verify-otp')
  @Public()
  @HttpCode(HttpStatus.OK)
  async verifyOtp(
    @Body() dto: VerifyOtpRequestDto,
    @Req() req: Request,
    @Res({ passthrough: true }) res: Response,
  ): Promise<VerifyOtpResponseDto> {
    const schoolId = req.school_id ?? '';
    const ipAddress = req.ip ?? req.socket?.remoteAddress;
    const userAgent = req.headers['user-agent'];

    const { response, refreshToken } = await this.verifyOtpService.verifyOtp(
      dto,
      schoolId,
      ipAddress,
      userAgent,
    );

    // Set refresh token as HttpOnly + Secure + SameSite=Strict cookie
    // Always Secure — hard architecture requirement.
    // Dev setup uses Docker nginx with HTTPS; for raw HTTP-only dev see .env.example.
    res.cookie(REFRESH_TOKEN_COOKIE, refreshToken, {
      httpOnly: true,
      secure: true,
      sameSite: 'strict',
      path: REFRESH_TOKEN_PATH,
      maxAge: 7 * 24 * 60 * 60 * 1000, // 7 days in ms
    });

    return response;
  }
}
