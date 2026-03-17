import { Controller, Post, Body, HttpCode, HttpStatus, Headers } from '@nestjs/common';
import { PromotionsService } from './service';
import { BulkPromoteDto } from './dto/request.dto';
import { RequirePermissions } from '../../../../common/decorators/require-permissions.decorator';
import { CurrentUser } from '../../../../common/decorators/current-user.decorator';
import { PERMISSIONS } from '@schoolos/config';
import type { AuthUser } from '@schoolos/types';
import { BadRequestException } from '@nestjs/common';

@Controller('academics/promotions')
export class PromotionsController {
  constructor(private readonly promotionsService: PromotionsService) {}

  @Post()
  @HttpCode(HttpStatus.ACCEPTED)
  @RequirePermissions(PERMISSIONS.ACADEMICS_PROMOTION_MANAGE)
  bulkPromote(
    @Body() dto: BulkPromoteDto,
    @CurrentUser() user: AuthUser,
    @Headers('idempotency-key') idempotencyKey: string,
  ) {
    if (!idempotencyKey) {
      throw new BadRequestException({
        error: { code: 'MISSING_IDEMPOTENCY_KEY', message: 'Idempotency-Key header is required.' },
      });
    }
    return this.promotionsService.bulkPromote(dto, user, idempotencyKey);
  }
}
