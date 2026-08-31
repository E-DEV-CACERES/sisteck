import { v4 as uuidv4 } from 'uuid';
import { postsRepository } from '../db/repositories/posts.repository';
import {
  Post,
  CreatePostDto,
  UpdatePostDto,
  PostType,
} from '../models/post.model';

export class PostsService {
  async findAll(organizationId: string): Promise<Post[]> {
    return postsRepository.findAll(organizationId);
  }

  async findById(organizationId: string, id: string): Promise<Post | undefined> {
    return postsRepository.findById(organizationId, id);
  }

  async findByIdGlobal(id: string) {
    return postsRepository.findByIdGlobal(id);
  }

  async create(organizationId: string, dto: CreatePostDto): Promise<Post> {
    const now = new Date().toISOString();
    const post = postsRepository.buildFromDto(dto, uuidv4(), now);
    return postsRepository.create(organizationId, post);
  }

  async update(organizationId: string, id: string, dto: UpdatePostDto): Promise<Post | null> {
    const post = await postsRepository.findById(organizationId, id);
    if (!post) return null;
    const now = new Date().toISOString();
    return postsRepository.update(organizationId, id, post, dto, now);
  }

  async updateGlobal(id: string, dto: UpdatePostDto): Promise<Post | null> {
    const post = await postsRepository.findByIdGlobal(id);
    if (!post) return null;
    const now = new Date().toISOString();
    return postsRepository.update(post.organizationId, id, post, dto, now);
  }

  async delete(organizationId: string, id: string): Promise<boolean> {
    return postsRepository.delete(organizationId, id);
  }

  async findByStatus(organizationId: string, status: Post['status']): Promise<Post[]> {
    return postsRepository.findByStatus(organizationId, status);
  }

  async findByType(organizationId: string, type: PostType): Promise<Post[]> {
    return postsRepository.findByType(organizationId, type);
  }
}

export const postsService = new PostsService();
