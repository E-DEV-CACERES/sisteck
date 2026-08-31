import { Request, Response } from 'express';
import { postsService } from '../services/posts.service';
import { aiService } from '../services/ai.service';
import { schedulerService } from '../services/scheduler.service';
import { metaService } from '../services/meta.service';
import { CreatePostDto, UpdatePostDto, GeneratePostDto, GenerateImageDto, SchedulePostDto } from '../models/post.model';
import { Platform } from '../models/scheduled-post.model';
import { getOrganizationId } from '../lib/tenant';
import { usageService } from '../services/usage.service';

export class PostsController {
  async getAll(req: Request, res: Response): Promise<void> {
    try {
      const organizationId = getOrganizationId(req);
      const posts = await postsService.findAll(organizationId);
      res.json(posts);
    } catch (error) {
      console.error('Error al listar posts:', error);
      res.status(500).json({ error: 'No se pudieron cargar los posts', details: String(error) });
    }
  }

  async getById(req: Request, res: Response): Promise<void> {
    const organizationId = getOrganizationId(req);
    const post = await postsService.findById(organizationId, req.params.id);
    if (!post) {
      res.status(404).json({ error: 'Post no encontrado' });
      return;
    }
    res.json(post);
  }

  async create(req: Request, res: Response): Promise<void> {
    const dto = req.body as CreatePostDto;
    if (!dto.type || !dto.content) {
      res.status(400).json({ error: 'type y content son requeridos' });
      return;
    }
    const organizationId = getOrganizationId(req);
    const post = await postsService.create(organizationId, dto);
    res.status(201).json(post);
  }

  async update(req: Request, res: Response): Promise<void> {
    const dto = req.body as UpdatePostDto;
    const organizationId = getOrganizationId(req);
    const post = await postsService.update(organizationId, req.params.id, dto);
    if (!post) {
      res.status(404).json({ error: 'Post no encontrado' });
      return;
    }
    res.json(post);
  }

  async delete(req: Request, res: Response): Promise<void> {
    const organizationId = getOrganizationId(req);
    const deleted = await postsService.delete(organizationId, req.params.id);
    if (!deleted) {
      res.status(404).json({ error: 'Post no encontrado' });
      return;
    }
    res.status(204).send();
  }

  async generate(req: Request, res: Response): Promise<void> {
    const dto = req.body as GeneratePostDto;
    if (!dto.type || !dto.topic) {
      res.status(400).json({ error: 'type y topic son requeridos' });
      return;
    }
    try {
      const organizationId = getOrganizationId(req);
      const result = await aiService.generate(dto, organizationId);
      await usageService.recordTextGeneration(organizationId);
      res.json(result);
    } catch (error) {
      res.status(500).json({ error: 'Error al generar contenido', details: String(error) });
    }
  }

  async generateImage(req: Request, res: Response): Promise<void> {
    const dto = req.body as GenerateImageDto;
    if (!dto.type || !dto.topic) {
      res.status(400).json({ error: 'type y topic son requeridos' });
      return;
    }
    try {
      const organizationId = getOrganizationId(req);
      const result = await aiService.generateImage(dto, organizationId);
      await usageService.recordImageGeneration(organizationId);
      res.json(result);
    } catch (error) {
      res.status(500).json({ error: 'Error al generar imagen', details: String(error) });
    }
  }

  async schedule(req: Request, res: Response): Promise<void> {
    const dto = req.body as SchedulePostDto;
    if (!dto.postId || !dto.scheduledAt || !dto.platform) {
      res.status(400).json({ error: 'postId, scheduledAt y platform son requeridos' });
      return;
    }
    const organizationId = getOrganizationId(req);
    const scheduled = await schedulerService.schedule(organizationId, dto);
    if (!scheduled) {
      res.status(404).json({ error: 'Post no encontrado' });
      return;
    }
    res.status(201).json(scheduled);
  }

  async getScheduled(req: Request, res: Response): Promise<void> {
    const organizationId = getOrganizationId(req);
    const scheduled = await schedulerService.findAll(organizationId);
    res.json(scheduled);
  }

  async publish(req: Request, res: Response): Promise<void> {
    const organizationId = getOrganizationId(req);
    const post = await postsService.findById(organizationId, req.params.id);
    if (!post) {
      res.status(404).json({ error: 'Post no encontrado' });
      return;
    }

    const platform = (req.body.platform as Platform) ?? 'facebook';
    const result = await metaService.publish(post, platform, organizationId);

    if (!result.success) {
      res.status(502).json({ error: result.error });
      return;
    }

    const updated = await postsService.update(organizationId, post.id, {
      status: 'published',
      publishedAt: new Date().toISOString(),
      metaPostId: result.metaPostId,
    });
    await usageService.recordPublish(organizationId);

    res.json({ published: true, metaPostId: result.metaPostId, post: updated });
  }
}

export const postsController = new PostsController();
