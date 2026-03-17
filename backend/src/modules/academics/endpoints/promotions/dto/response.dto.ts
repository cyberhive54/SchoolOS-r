export interface PromotionResultDto {
  promoted: number;
  failed: number;
  errors: Array<{ student_id: string; reason: string }>;
}
