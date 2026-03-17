import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { NotFoundException } from '@nestjs/common';
import { PromotionsService } from '../service';
import { ClassSectionEntity } from '../../../entities/class-section.entity';
import { AcademicYearEntity } from '../../../entities/academic-year.entity';
import { AuditService } from '../../../../../modules/platform/audit/audit.service';
import type { AuthUser } from '@schoolos/types';

const mockRepo = () => ({ findOne: jest.fn() });
const mockAudit = () => ({ log: jest.fn() });
const mockUser: AuthUser = { id: 'u1', email: 'a@b.com', first_name: 'A', last_name: 'B', role: 'admin', school_id: 's1', membership_id: 'm1' };

describe('PromotionsService', () => {
  let service: PromotionsService;
  let yearRepo: ReturnType<typeof mockRepo>;
  let csRepo: ReturnType<typeof mockRepo>;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        PromotionsService,
        { provide: getRepositoryToken(ClassSectionEntity), useFactory: mockRepo },
        { provide: getRepositoryToken(AcademicYearEntity), useFactory: mockRepo },
        { provide: AuditService, useFactory: mockAudit },
      ],
    }).compile();
    service = module.get<PromotionsService>(PromotionsService);
    yearRepo = module.get(getRepositoryToken(AcademicYearEntity));
    csRepo = module.get(getRepositoryToken(ClassSectionEntity));
  });

  it('should throw NotFoundException if source year not found', async () => {
    yearRepo.findOne.mockResolvedValue(null);
    csRepo.findOne.mockResolvedValue(null);
    await expect(service.bulkPromote({
      from_academic_year_id: 'y1', to_academic_year_id: 'y2',
      from_class_section_id: 'cs1', to_class_section_id: 'cs2',
      student_ids: ['s1'],
    }, mockUser)).rejects.toThrow(NotFoundException);
  });

  it('should return promotion result with correct count', async () => {
    const mockYear = { id: 'y1', school_id: 's1', name: '2024-25', start_date: '2024-04-01', end_date: '2025-03-31', is_current: true, created_at: new Date(), updated_at: new Date() };
    const mockCs = { id: 'cs1', school_id: 's1', class_id: 'c1', section_id: 'sec1', academic_year_id: 'y1', capacity: null, room_no: null, created_at: new Date(), updated_at: new Date() };
    yearRepo.findOne.mockResolvedValue(mockYear);
    csRepo.findOne.mockResolvedValue(mockCs);
    const result = await service.bulkPromote({
      from_academic_year_id: 'y1', to_academic_year_id: 'y2',
      from_class_section_id: 'cs1', to_class_section_id: 'cs2',
      student_ids: ['s1', 's2'],
    }, mockUser);
    expect(result.promoted).toBe(2);
    expect(result.failed).toBe(0);
  });
});
