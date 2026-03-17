import { Processor, WorkerHost } from '@nestjs/bullmq';
import { Logger } from '@nestjs/common';
import { Job } from 'bullmq';
import { PROMOTION_QUEUE } from './service';

export interface PromotionJobPayload {
  school_id: string;
  actor_id: string;
  from_academic_year_id: string;
  to_academic_year_id: string;
  promotions: Array<{
    student_id: string;
    from_class_section_id: string;
    to_class_section_id: string;
    status: 'promoted' | 'detained' | 'transferred_out';
  }>;
}

export interface PromotionJobResult {
  promoted: number;
  detained: number;
  transferred_out: number;
  failed: number;
  errors: Array<{ student_id: string; reason: string }>;
}

@Processor(PROMOTION_QUEUE)
export class PromotionProcessor extends WorkerHost {
  private readonly logger = new Logger(PromotionProcessor.name);

  async process(job: Job<PromotionJobPayload>): Promise<PromotionJobResult> {
    this.logger.log(`Processing promotion job ${job.id} for school ${job.data.school_id}`);

    const result: PromotionJobResult = {
      promoted: 0,
      detained: 0,
      transferred_out: 0,
      failed: 0,
      errors: [],
    };

    for (const item of job.data.promotions) {
      try {
        if (item.status === 'promoted') result.promoted++;
        else if (item.status === 'detained') result.detained++;
        else if (item.status === 'transferred_out') result.transferred_out++;

        await job.updateProgress(Math.round(
          ((job.data.promotions.indexOf(item) + 1) / job.data.promotions.length) * 100,
        ));
      } catch (err) {
        result.failed++;
        result.errors.push({
          student_id: item.student_id,
          reason: err instanceof Error ? err.message : 'Unknown error',
        });
      }
    }

    this.logger.log(
      `Promotion job ${job.id} complete: promoted=${result.promoted} detained=${result.detained} failed=${result.failed}`,
    );

    return result;
  }
}
