import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { NotFoundException, ConflictException } from '@nestjs/common';
import { ClassSectionsService } from '../service';
import { ClassSectionEntity } from '../../../entities/class-section.entity';
import { ClassEntity } from '../../../entities/class.entity';
import { SectionEntity } from '../../../entities/section.entity';
import { AcademicYearEntity } from '../../../entities/academic-year.entity';
import { ClassSectionSubjectEntity } from '../../../entities/class-section-subject.entity';
import { ClassTeacherAssignmentEntity } from '../../../entities/class-teacher-assignment.entity';
import { TeacherSubjectAssignmentEntity } from '../../../entities/teacher-subject-assignment.entity';
import { SubjectEntity } from '../../../entities/subject.entity';
import { AuditService } from '../../../../../modules/platform/audit/audit.service';
import type { AuthUser } from '@schoolos/types';

const mockRepo = () => ({ findOne: jest.fn(), find: jest.fn(), create: jest.fn(), save: jest.fn(), remove: jest.fn(), delete: jest.fn(), count: jest.fn() });
const mockAudit = () => ({ log: jest.fn() });
const mockUser: AuthUser = { id: 'u1', email: 'a@b.com', first_name: 'A', last_name: 'B', role: 'admin', school_id: 's1', membership_id: 'm1' };

describe('ClassSectionsService', () => {
  let service: ClassSectionsService;
  let cSectionRepo: ReturnType<typeof mockRepo>;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        ClassSectionsService,
        { provide: getRepositoryToken(ClassSectionEntity), useFactory: mockRepo },
        { provide: getRepositoryToken(ClassEntity), useFactory: mockRepo },
        { provide: getRepositoryToken(SectionEntity), useFactory: mockRepo },
        { provide: getRepositoryToken(AcademicYearEntity), useFactory: mockRepo },
        { provide: getRepositoryToken(ClassSectionSubjectEntity), useFactory: mockRepo },
        { provide: getRepositoryToken(ClassTeacherAssignmentEntity), useFactory: mockRepo },
        { provide: getRepositoryToken(TeacherSubjectAssignmentEntity), useFactory: mockRepo },
        { provide: getRepositoryToken(SubjectEntity), useFactory: mockRepo },
        { provide: AuditService, useFactory: mockAudit },
      ],
    }).compile();

    service = module.get<ClassSectionsService>(ClassSectionsService);
    cSectionRepo = module.get(getRepositoryToken(ClassSectionEntity));
  });

  it('should throw NotFoundException for missing class-section', async () => {
    cSectionRepo.findOne.mockResolvedValue(null);
    await expect(service.findOne('missing', 's1')).rejects.toThrow(NotFoundException);
  });

  it('should throw ConflictException if class-section combo already exists', async () => {
    cSectionRepo.findOne.mockResolvedValue({ id: 'existing' });
    await expect(service.create({ class_id: 'c1', section_id: 's1', academic_year_id: 'y1' }, mockUser)).rejects.toThrow(ConflictException);
  });
});
