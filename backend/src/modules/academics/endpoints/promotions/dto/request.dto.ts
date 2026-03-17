import { IsUUID, IsArray, ArrayMinSize } from 'class-validator';

export class BulkPromoteDto {
  @IsUUID()
  from_academic_year_id!: string;

  @IsUUID()
  to_academic_year_id!: string;

  @IsUUID()
  from_class_section_id!: string;

  @IsUUID()
  to_class_section_id!: string;

  @IsArray()
  @ArrayMinSize(1)
  @IsUUID('4', { each: true })
  student_ids!: string[];
}
