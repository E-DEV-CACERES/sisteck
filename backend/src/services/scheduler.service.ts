import { v4 as uuidv4 } from 'uuid';
import { scheduledRepository } from '../db/repositories/scheduled.repository';
import { SchedulePostDto } from '../models/post.model';
import { ScheduledPost } from '../models/scheduled-post.model';
import { postsService } from './posts.service';

export class SchedulerService {
  async schedule(organizationId: string, dto: SchedulePostDto): Promise<ScheduledPost | null> {
    const post = await postsService.findById(organizationId, dto.postId);
    if (!post) return null;

    const scheduled: ScheduledPost = {
      id: uuidv4(),
      postId: dto.postId,
      scheduledAt: dto.scheduledAt,
      platform: dto.platform,
      status: 'pending',
      createdAt: new Date().toISOString(),
    };

    await scheduledRepository.create(scheduled);

    await postsService.update(organizationId, dto.postId, {
      status: 'scheduled',
      scheduledAt: dto.scheduledAt,
    });

    return scheduled;
  }

  async findAll(organizationId: string): Promise<ScheduledPost[]> {
    return scheduledRepository.findAll(organizationId);
  }

  async findById(organizationId: string, id: string): Promise<ScheduledPost | undefined> {
    return scheduledRepository.findById(organizationId, id);
  }

  async findPending(organizationId: string): Promise<ScheduledPost[]> {
    return scheduledRepository.findPending(organizationId);
  }
}

export const schedulerService = new SchedulerService();
