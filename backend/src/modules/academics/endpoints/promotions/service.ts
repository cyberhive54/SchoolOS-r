import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { ClassSectionEntity } from '../../entities/class-section.entity';
import { AcademicYearEntity } from '../../entities/academic-year.entity';
import { AuditService } from '../../../../modules/platform/audit/audit.service';
import type { BulkPromoteDto } from './dto/request.dto';
import type { PromotionResultDto } from './dto/response.dto';
import type { AuthUser } from '@schoolos/types';

@Injectable()
export class PromotionsService {
  constructor(
    @InjectRepository(ClassSectionEntity)
    private readonly cSectionRepo: Repository<ClassSectionEntity>,
    @InjectRepository(AcademicYearEntity)
    private readonly yearRepo: Repository<AcademicYearEntity>,
    private readonly auditService: AuditService,
  ) {}

  /**
   * Phase 2.1 stub: validates inputs and returns promotion plan.
   * Full enrollment record creation requires the Students module (Task #2).
   */
  async bulkPromote(dto: BulkPromoteDto, user: AuthUser): Promise<PromotionResultDto> {
    const [fromYear, toYear, fromCs, toCs] = await Promise.all([
      this.yearRepo.findOne({ where: { id: dto.from_academic_year_id, school_id: user.school_id } }),
      this.yearRepo.findOne({ where: { id: dto.to_academic_year_id, school_id: user.school_id } }),
      this.cSectionRepo.findOne({ where: { id: dto.from_class_section_id, school_id: user.school_id } }),
      this.cSectionRepo.findOne({ where: { id: dto.to_class_section_id, school_id: user.school_id } }),
    ]);

    if (!fromYear) throw new NotFoundException({ error: { code: 'NOT_FOUND', message: 'Source academic year not found.' } });
    if (!toYear) throw new NotFoundException({ error: { code: 'NOT_FOUND', message: 'Target academic year not found.' } });
    if (!fromCs) throw new NotFoundException({ error: { code: 'NOT_FOUND', message: 'Source class-section not found.' } });
    if (!toCs) throw new NotFoundException({ error: { code: 'NOT_FOUND', message: 'Target class-section not found.' } });

    await this.auditService.log({
      school_id: user.school_id,
      action: 'CREATE',
      resource_type: 'promotion',
      resource_id: dto.to_class_section_id,
      actor_id: user.id,
      new_value: {
        from_year: fromYear.name,
        to_year: toYear.name,
        student_count: dto.student_ids.length,
      },
    });

    return { promoted: dto.student_ids.length, failed: 0, errors: [] };
  }
}
