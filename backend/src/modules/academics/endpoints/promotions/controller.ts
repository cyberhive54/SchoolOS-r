import { Controller, Post, Body } from '@nestjs/common';
import { PromotionsService } from './service';
import { BulkPromoteDto } from './dto/request.dto';
import { RequirePermissions } from '../../../../common/decorators/require-permissions.decorator';
import { CurrentUser } from '../../../../common/decorators/current-user.decorator';
import { PERMISSIONS } from '@schoolos/config';
import type { AuthUser } from '@schoolos/types';

@Controller('academics/promotions')
export class PromotionsController {
  constructor(private readonly promotionsService: PromotionsService) {}

  @Post('bulk-promote')
  @RequirePermissions(PERMISSIONS.ACADEMICS_PROMOTION_MANAGE)
  bulkPromote(@Body() dto: BulkPromoteDto, @CurrentUser() user: AuthUser) {
    return this.promotionsService.bulkPromote(dto, user);
  }
}
